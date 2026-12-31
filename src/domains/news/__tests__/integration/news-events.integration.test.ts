/** The history of an article on PostgreSQL, and the publish that asks first. */
import { db } from '@db/client'
import { newsArticle, newsArticleEvent, user } from '@db/schemas'
import { newsDraftRepository } from '@news/repositories/news-draft'
import { newsEventRepository } from '@news/repositories/news-event'
import { newsReviewRepository as review } from '@news/repositories/news-review'
import { reviewService } from '@news/services/review'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { draft, publishing, read, values } from './review-support'
import { removeRows, seedCatalog } from './support'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    APP_BASE_URL: 'http://127.0.0.1:4321',
  },
}))

const enabled = !!process.env.RUN_DB_TESTS
const EDITOR = 'news-it-editor'

const eventsOf = (articleId: number) =>
  db
    .select()
    .from(newsArticleEvent)
    .where(eq(newsArticleEvent.articleId, articleId))
    .orderBy(asc(newsArticleEvent.id))

const addEditor = () =>
  db
    .insert(user)
    .values({ id: EDITOR, name: 'IT', email: 'news-it@example.test' })
    .onConflictDoNothing()

describe.skipIf(!enabled)('news article events', () => {
  beforeAll(async () => {
    await removeRows()
    await seedCatalog()
    await addEditor()
  })
  afterAll(async () => {
    await removeRows()
    await db.delete(user).where(eq(user.id, EDITOR))
  })

  it('appends one event per change and never touches an earlier one', async () => {
    // An article from before there were events.
    const { id } = await draft([], 'history')
    expect(await eventsOf(id)).toEqual([])
    const save = async (next: typeof values) =>
      review.write({
        id,
        version: (await read(id)).updatedAt,
        values: next,
        editorId: EDITOR,
      })

    await save(values)
    const [first] = await eventsOf(id)
    await save(values)
    const { updatedAt } = await read(id)
    await review.transition(id, updatedAt, 'draft', 'discarded', EDITOR)

    const events = await eventsOf(id)
    expect(events[0]).toEqual(first)
    expect(events.map(({ kind }) => kind)).toEqual([
      'edited',
      'edited',
      'discarded',
    ])
    expect(first).toMatchObject({
      actor: 'person',
      actorId: EDITOR,
      title: values.title,
      body: values.body,
    })
    // The same text again is not kept again.
    expect(events[1]).toMatchObject({ title: null, body: null })
  })

  it('writes the change and its event together or neither', async () => {
    const { id } = await draft([], 'atomic')
    const { updatedAt: version } = await read(id)

    // An editor that does not exist breaks the event.
    await expect(
      review.write({ id, version, values, editorId: 'nobody-it' })
    ).rejects.toThrow()

    expect((await read(id)).title).toBe('News IT')
    expect(await eventsOf(id)).toEqual([])
  })

  it('asks for the open alerts, then records what was agreed to', async () => {
    const { id } = await draft([], 'alerts')
    await db
      .update(newsArticle)
      .set({ doubts: [{ code: 'no-reading' }] })
      .where(eq(newsArticle.id, id))
    const { updatedAt: version, storyId } = await read(id)
    const shown = await review.readShown(storyId)

    const first = await reviewService.publish(id, { version, shown }, EDITOR)
    if (first.ok) throw new Error('published without asking')
    expect(first.reason).toBe('confirm-alerts')
    expect((await read(id)).status).toBe('draft')

    const yes = { version, shown, acknowledged: first.digest }
    const both = await Promise.all([
      reviewService.publish(id, yes, EDITOR),
      reviewService.publish(id, yes, EDITOR),
    ])

    expect(both.filter((result) => result.ok)).toHaveLength(1)
    const events = await eventsOf(id)
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ kind: 'published', actorId: EDITOR })
    expect(events[0].details).toMatchObject({ acknowledged: first.alerts })
  })

  it('keeps the history of a deleted editor account', async () => {
    const { id } = await draft([], 'gone')
    await review.write({
      id,
      version: (await read(id)).updatedAt,
      publish: await publishing(id),
    })
    const { updatedAt } = await read(id)
    await review.transition(id, updatedAt, 'published', 'draft', EDITOR)

    await db.delete(user).where(eq(user.id, EDITOR))

    const events = await eventsOf(id)
    expect(events.at(-1)).toMatchObject({
      kind: 'unpublished',
      actor: 'person',
      actorId: null,
    })
    await addEditor()
  })

  it('still asks for a source conflict after the headline is edited', async () => {
    const { id } = await draft([], 'conflict')
    const quote = 'Sources disagree on the date: May or June.'
    await db
      .update(newsArticle)
      .set({
        doubts: [{ code: 'flag', kind: 'source-conflict', quote }],
        checkFlags: [{ kind: 'source-conflict', text: quote, block: null }],
      })
      .where(eq(newsArticle.id, id))
    const before = await read(id)

    const saved = await reviewService.save(
      id,
      {
        version: before.updatedAt,
        title: 'Another headline',
        standfirst: before.standfirst,
        blocks: [{ from: 0, text: 'Text' }],
        entry: null,
        opening: null,
        inline: [],
        confirmWarnings: true,
      },
      EDITOR
    )
    expect(saved.ok).toBe(true)

    const { updatedAt: version, storyId } = await read(id)
    const shown = await review.readShown(storyId)
    const asked = await reviewService.publish(
      id,
      { version, shown, confirmWarnings: true },
      EDITOR
    )
    if (asked.ok) throw new Error('published without asking')
    expect(asked.alerts?.join()).toContain('May or June')
    const acknowledged = asked.digest
    await reviewService.publish(id, { version, shown, acknowledged }, EDITOR)
    expect((await eventsOf(id)).at(-1)?.details).toMatchObject({
      acknowledged: asked.alerts,
    })
  })

  it('compares the sources with those of the reading of the text', async () => {
    const { id } = await draft([], 'baseline')
    const page = (url: string, hash: string) => ({
      url,
      hash,
      readAt: '2026-12-20T10:00:00Z',
    })
    const add = (
      kind: 'written' | 'read' | 'rewritten',
      ...pages: ReturnType<typeof page>[]
    ) =>
      db.insert(newsArticleEvent).values({
        articleId: id,
        actor: 'system',
        kind,
        details: pages.length ? { evidence: { pages, sentences: [] } } : {},
      })
    const baseline = async () =>
      (await newsEventRepository.readPages(id))
        .map(({ url, hash }) => `${url}:${hash}`)
        .sort()

    await add('written')
    await add('read', page('a', '1'))
    // A later check saw a changed page and one more.
    await add('read', page('a', '2'), page('b', '1'))
    expect(await baseline()).toEqual(['a:1', 'b:1'])

    await add('rewritten')
    await add('read', page('a', '3'))
    expect(await baseline()).toEqual(['a:3'])
  })

  it('records the mark of changed facts, without evidence', async () => {
    const { id } = await draft([], 'facts')
    const mark = { detail: 'f2', kind: 'k' }
    await newsDraftRepository.markFacts(id, mark, false, [])
    expect(await eventsOf(id)).toEqual([])

    await newsDraftRepository.markFacts(id, mark, true, [])

    const events = await eventsOf(id)
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ kind: 'read', actor: 'system' })
    expect(events[0].doubts).toContainEqual({ code: 'facts-changed' })
    expect(events[0].details).not.toHaveProperty('evidence')
  })

  it('sums decisions on what the system would have published', async () => {
    const before = await newsEventRepository.decisions()
    const decided = async (slug: string, isEdited: boolean) => {
      const { id } = await draft([], slug)
      await db.insert(newsArticleEvent).values({
        articleId: id,
        actor: 'system',
        kind: 'written',
        details: { would_publish: true },
      })
      if (isEdited) {
        await review.write({
          id,
          version: (await read(id)).updatedAt,
          values,
          editorId: EDITOR,
        })
      }
      await review.write({
        id,
        version: (await read(id)).updatedAt,
        publish: { ...(await publishing(id)), approvedBy: EDITOR },
      })
    }

    await decided('as-is', false)
    await decided('touched', true)

    expect(await newsEventRepository.decisions()).toEqual({
      asIs: before.asIs + 1,
      edited: before.edited + 1,
      discarded: before.discarded,
    })
  })
})
