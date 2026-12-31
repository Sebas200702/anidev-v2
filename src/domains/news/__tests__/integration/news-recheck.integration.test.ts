/** Which drafts are judged again, and how the decision is stored. */
import { newsArticle, newsStory } from '@db/schemas'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { facts } from './composer-fakes'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    APP_BASE_URL: 'http://127.0.0.1:4321',
  },
}))

const load = async () => ({
  ...(await import('@db/client')),
  ...(await import('@news/repositories/news-draft')),
  ...(await import('@news/repositories/news-article')),
  s: await import('./support'),
})

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('held drafts judged again on PostgreSQL', () => {
  let m: Awaited<ReturnType<typeof load>>
  let count = 0

  /** A draft held by these codes, written from today's facts. */
  const held = async (
    codes: string[],
    values: Partial<typeof newsArticle.$inferInsert> = {},
    detail?: string
  ) => {
    const storyId = await m.s.addStory([
      {
        storyId: 0,
        entityType: 'anime',
        entityId: m.s.SAFE,
        confidence: 1,
        isMain: true,
      },
    ])
    await m.s.addSignal(
      storyId,
      `https://example.test/recheck-${++count}`,
      facts
    )
    const story = await m.newsDraftRepository.readStory(storyId)
    const mark = {
      code: 'read-from',
      detail: detail ?? story?.facts,
      kind: 'k',
      shown: story?.shown,
    }
    const at = new Date(Date.now() - 2 * 3_600_000)
    await m.s.addArticle(storyId, {
      status: 'draft',
      slug: `recheck-${storyId}`,
      language: 'en',
      composedBy: 'model',
      modelName: 'groq/gpt',
      publishedAt: null,
      approvedAt: null,
      approvedVia: null,
      createdAt: at,
      updatedAt: at,
      doubts: [...codes.map((code) => ({ code })), mark],
      ...values,
    })
    return storyId
  }
  const dueFor = async (storyId: number) =>
    (await m.newsDraftRepository.dueDrafts(storyId)).length

  beforeAll(async () => {
    m = await load()
    await m.s.removeRows()
    await m.s.seedCatalog()
  })
  afterAll(() => m.s.removeRows())

  it('takes a draft held by what passes, with the same facts', async () => {
    expect(await dueFor(await held(['no-reading']))).toBe(1)
    expect(await dueFor(await held(['daily-limit', 'no-reading']))).toBe(1)
  })

  it('takes one nobody read whatever else it says, of any age', async () => {
    const old = new Date(Date.now() - 8 * 86_400_000)
    const others = [
      await held(['no-reading', 'auto-off', 'no-entry']),
      await held(['no-reading'], {}, 'w4:other'),
      await held(['no-reading'], { createdAt: old, updatedAt: old }),
    ]
    for (const storyId of others) expect(await dueFor(storyId)).toBe(1)
  })

  it('leaves every other draft', async () => {
    // Each case below differs from this due draft in one thing.
    expect(await dueFor(await held(['no-reading']))).toBe(1)
    const others = [
      await held([]),
      await held(['auto-off']),
      await held(['daily-limit'], { updatedAt: new Date() }),
      await held(['no-reading'], { status: 'discarded' }),
    ]
    for (const storyId of others) expect(await dueFor(storyId)).toBe(0)
  })

  it('reads again a rewrite or a person text nobody could check', async () => {
    const rewritten = await held(['no-reading'], { updatedAt: new Date() })
    const person = await held(['no-reading'], { composedBy: 'person' })
    for (const storyId of [rewritten, person]) {
      const [due] = await m.newsDraftRepository.dueDrafts(storyId)
      expect(due.isUntouched).toBe(false)
    }
  })

  it('publishes by the system and keeps the dates of an untouched draft', async () => {
    const storyId = await held(['no-reading'])
    await m.db
      .update(newsStory)
      .set({ type: 'announcement' })
      .where(eq(newsStory.id, storyId))
    const [due] = await m.newsDraftRepository.dueDrafts(storyId)
    const story = await m.newsDraftRepository.readStory(storyId)
    const options = { canPublish: true, shown: story?.shown ?? '' }

    await m.newsDraftRepository.settleDue(storyId, due, () => [], options)

    const [row] = await m.db
      .select()
      .from(newsArticle)
      .where(eq(newsArticle.storyId, storyId))
    expect(row).toMatchObject({ status: 'published', approvedVia: 'system' })
    expect(row.createdAt).toEqual(row.updatedAt)
  })

  it('keeps with a stored draft the sources it was written from', async () => {
    const storyId = await held(['no-reading'])
    const [due] = await m.newsDraftRepository.dueDrafts(storyId)
    const story = await m.newsDraftRepository.readStory(storyId)

    expect(due.doubts).toContainEqual(
      expect.objectContaining({ code: 'read-from', shown: story?.shown })
    )
  })

  it('stores what the readers said and never the text again', async () => {
    const storyId = await held(['no-reading'])
    const [due] = await m.newsDraftRepository.dueDrafts(storyId)
    const read = async () =>
      (
        await m.db
          .select()
          .from(newsArticle)
          .where(eq(newsArticle.storyId, storyId))
      )[0]
    const before = await read()
    const flag = { kind: 'time' as const, text: 'It is soon.', block: null }
    await m.newsDraftRepository.settleDue(
      storyId,
      due,
      () => [{ code: 'auto-off' }, { code: 'checked' }],
      { canPublish: false, shown: '', checkFlags: [flag] }
    )
    const after = await read()
    expect(after).toMatchObject({
      status: 'draft',
      title: before.title,
      body: before.body,
      checkFlags: [flag],
    })
    expect(after.doubts).toEqual(
      expect.arrayContaining([{ code: 'auto-off' }, { code: 'checked' }])
    )
    expect(await dueFor(storyId)).toBe(0)
  })

  it('lets a save made meanwhile win', async () => {
    const storyId = await held(['no-reading'])
    const [due] = await m.newsDraftRepository.dueDrafts(storyId)
    await m.db
      .update(newsArticle)
      .set({ updatedAt: new Date() })
      .where(eq(newsArticle.storyId, storyId))
    const options = { canPublish: true, shown: '' }

    expect(
      await m.newsDraftRepository.settleDue(storyId, due, () => [], options)
    ).toBeNull()
  })
})
