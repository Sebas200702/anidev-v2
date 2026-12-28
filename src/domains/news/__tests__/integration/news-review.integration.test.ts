/**
 * The editor's writes on PostgreSQL: versions, stamps, slug freeze, queue.
 */
import { db } from '@db/client'
import { newsArticle } from '@db/schemas'
import { newsDraftRepository } from '@news/repositories/news-draft'
import { newsReviewRepository as review } from '@news/repositories/news-review'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { draft, publishing, read, values } from './review-support'
import { removeRows, seedCatalog } from './support'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', DATABASE_URL: process.env.DATABASE_URL },
}))

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('news-review', () => {
  beforeAll(async () => {
    await removeRows()
    await seedCatalog()
  })
  afterAll(removeRows)

  it('writes once per version and stamps only a publish', async () => {
    const { id } = await draft([], 'versions')
    const { updatedAt: version } = await read(id)
    const saved = await review.write({ id, version, values })
    expect(saved).toEqual({ id, slug: 'versions' })
    expect(await review.write({ id, version, values })).toBeNull()
    expect((await read(id)).status).toBe('draft')
    expect((await read(id)).approvedAt).toBeNull()

    await review.write({
      id,
      version: (await read(id)).updatedAt,
      values,
      publish: await publishing(id),
    })
    const published = await read(id)
    expect(published.status).toBe('published')
    expect(published.publishedAt).not.toBeNull()
    expect(published.approvedAt).not.toBeNull()

    await review.transition(id, published.updatedAt, 'published', 'draft')
    await review.write({
      id,
      version: (await read(id)).updatedAt,
      values,
      publish: await publishing(id),
    })
    expect((await read(id)).publishedAt).toBe(published.publishedAt)
  })

  it('moves a status only from the one named', async () => {
    const { id } = await draft([], 'status')
    const { updatedAt } = await read(id)
    expect(
      await review.transition(id, updatedAt, 'published', 'draft')
    ).toBeNull()
    expect(
      await review.transition(id, updatedAt, 'draft', 'discarded')
    ).toEqual({ id, slug: 'status', version: (await read(id)).updatedAt })
  })

  it('rewrites an edited draft only when told, and keeps a slug once public', async () => {
    const { storyId, id } = await draft([], 'frozen')
    await db
      .update(newsArticle)
      .set({
        composedBy: 'person',
        publishedAt: new Date(),
        body: [
          { type: 'paragraph', text: 'Old' },
          { type: 'note', text: 'Mine' },
        ],
      })
      .where(eq(newsArticle.id, id))
    const story = await newsDraftRepository.readStory(storyId)
    if (!story?.article) throw new Error('missing')
    const written = {
      ...values,
      title: 'Another title',
      composedBy: 'template' as const,
      modelName: null,
    }
    const replace = (overwrite: boolean) =>
      newsDraftRepository.replaceDraft(
        storyId,
        story.article as NonNullable<typeof story.article>,
        written,
        overwrite,
        () => [],
        { canPublish: false, shown: story.shown }
      )
    expect(await replace(false)).toBeNull()
    expect(await replace(true)).toMatchObject({ id, slug: 'frozen' })
    expect((await read(id)).body).toEqual([
      ...values.body,
      { type: 'note', text: 'Mine' },
    ])
  })

  it('lists the drafts and what was published, with who approved', async () => {
    const { id } = await draft([], 'listed')
    expect(await review.listDraftIds(50)).toContain(id)

    const { updatedAt: version } = await read(id)
    await review.write({ id, version, publish: await publishing(id) })

    expect(await review.listDraftIds(50)).not.toContain(id)
    expect((await review.listPublished(50))[0]).toMatchObject({
      id,
      title: 'News IT',
      approvedVia: 'person',
    })
  })

  it('lists the drafts with nothing left to look at first', async () => {
    const doubtsOf = async (id: number, doubts: object[]) =>
      db.update(newsArticle).set({ doubts }).where(eq(newsArticle.id, id))
    const { id: ready } = await draft([], 'ready')
    const { id: marked } = await draft([], 'marked')
    await doubtsOf(ready, [{ code: 'auto-off' }, { code: 'checked' }])
    await doubtsOf(marked, [{ code: 'type', kind: 'death' }])
    const ids = await review.listDraftIds(100)
    expect(ids).toContain(marked)
    expect(ids.indexOf(ready)).toBeLessThan(ids.indexOf(marked))
  })

  it('keeps stories without facts apart, however old', async () => {
    const { id } = await draft([], 'thin')
    await db
      .update(newsArticle)
      .set({ doubts: [{ code: 'no-facts' }] })
      .where(eq(newsArticle.id, id))
    expect(await review.listDraftIds(100)).not.toContain(id)
    expect(await review.listThinIds(100)).toContain(id)

    await db
      .update(newsArticle)
      .set({ createdAt: new Date(Date.now() - 8 * 86_400_000) })
      .where(eq(newsArticle.id, id))
    expect(await review.listThinIds(100)).toContain(id)
    expect((await read(id)).status).toBe('draft')
  })
})
