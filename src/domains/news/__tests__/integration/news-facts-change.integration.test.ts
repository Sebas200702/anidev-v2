/**
 * Drafts whose facts arrive or change, on a real Postgres and Dragonfly.
 */
import { newsSignal } from '@db/schemas/news-signal'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { answer, facts } from './composer-fakes'
import { load } from './composer-setup'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    APP_BASE_URL: 'http://127.0.0.1:4321',
  },
}))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: vi.fn() }))
vi.mock('@ai/agents/news-checker', () => ({
  checkNewsArticle: async () => ({ ok: false }),
}))

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('facts that arrive later', () => {
  let m: Awaited<ReturnType<typeof load>>

  beforeAll(async () => {
    m = await load()
    await m.s.removeRows()
    await m.s.seedCatalog()
  })
  afterAll(() => m.s.removeRows())

  it('holds a story without facts and takes it up when they arrive', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Arrived'))
    const id = await m.s.addStory([m.link(m.s.SAFE)])
    await m.s.addSignal(id, 'https://example.test/thin', { dates: ['2027'] })

    expect(await m.composeStory(id)).toMatchObject({ needsFacts: true })
    expect((await m.stored(id))[0]).toMatchObject({
      status: 'draft',
      doubts: expect.arrayContaining([
        expect.objectContaining({ code: 'no-facts' }),
      ]),
    })
    expect(await pending()).not.toContain(id)

    await m.s.addSignal(id, 'https://example.test/full', facts)
    expect(await pending()).toContain(id)
    expect(await m.composeStory(id)).toMatchObject({ composedBy: 'model' })
    expect(m.writer()).toHaveBeenCalledTimes(1)
  })

  const rows = async (id: number) => (await m.stored(id))[0]
  const moveFacts = (id: number, date: string) =>
    m.db
      .update(newsSignal)
      .set({ facts: { ...facts, dated: [`premiere|${date}|News safe`] } })
      .where(eq(newsSignal.storyId, id))
  const pending = () => m.newsDraftRepository.pendingStoryIds(50)

  it('writes an untouched draft again, once per change of facts', async () => {
    m.writer().mockReset().mockResolvedValue(answer('First facts'))
    const id = await m.story('moved')
    await m.composeStory(id)
    expect(await pending()).not.toContain(id)

    await moveFacts(id, '2027-05-05')
    expect(await pending()).toContain(id)
    expect(await m.composeStory(id)).toMatchObject({ status: 'stored' })
    expect(await pending()).not.toContain(id)
    await m.composeStory(id)
    expect(m.writer()).toHaveBeenCalledTimes(2)
  })

  it('only warns on a draft a person asked to rewrite', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Asked'))
    const id = await m.story('asked')
    await m.composeStory(id)
    await m.recomposeStory(id)
    const before = await rows(id)

    await moveFacts(id, '2027-06-06')
    await m.composeStory(id)

    const after = await rows(id)
    expect(m.writer()).toHaveBeenCalledTimes(2)
    expect(after.title).toBe(before.title)
    expect(after.updatedAt).toEqual(before.updatedAt)
    expect(after.doubts).toEqual(
      expect.arrayContaining([{ code: 'facts-changed' }])
    )
    expect(await pending()).not.toContain(id)
  })
})
