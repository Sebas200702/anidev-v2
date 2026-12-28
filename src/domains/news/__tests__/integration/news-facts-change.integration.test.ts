/**
 * Drafts whose facts arrive or change, on a real Postgres and Dragonfly.
 */
import { newsSignal } from '@db/schemas/news-signal'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { answer, facts } from './composer-fakes'
import { load } from './composer-setup'
import { AiError } from '@lib/ai/errors'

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

  it('makes no draft without facts and takes the story up when they arrive', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Arrived'))
    const id = await m.s.addStory([m.link(m.s.SAFE)])
    await m.s.addSignal(id, 'https://example.test/thin', { dates: ['2027'] })

    expect(await m.composeStory(id)).toMatchObject({ reason: 'too-few-facts' })
    expect(await m.stored(id)).toEqual([])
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

  it('names who died on a draft a person asked for, once, keeping its text', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Asked too'))
    const id = await m.story('late')
    await m.composeStory(id)
    await m.recomposeStory(id)
    const before = await rows(id)

    for (const date of ['2027-07-07', '2027-08-08']) {
      await m.db
        .update(newsSignal)
        .set({
          facts: {
            ...facts,
            dated: [`premiere|${date}|News safe`],
            deceased: ['Emi Oka'],
          },
        })
        .where(eq(newsSignal.storyId, id))
      await m.composeStory(id)
    }

    const after = await rows(id)
    const codes = (after.doubts as { code: string }[]).map(({ code }) => code)
    expect(after.title).toBe(before.title)
    for (const code of ['deceased', 'facts-changed', 'read-from']) {
      expect(codes.filter((found) => found === code)).toHaveLength(1)
    }
    const story = await m.newsDraftRepository.readStory(id)
    expect(story?.article?.isStale).toBe(true)
  })

  const noQuota = () =>
    m
      .writer()
      .mockReset()
      .mockResolvedValue({
        ok: false as const,
        error: new AiError('no-quota'),
      })

  it('replaces the text a run without quota once left outdated', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Told from old facts'))
    const id = await m.story('charisma')
    await m.composeStory(id)
    const story = await m.newsDraftRepository.readStory(id)
    const mark = story?.article?.mark
    if (!story?.article || !mark) throw new Error('No draft')
    // As production held it: today's mark beside the doubt.
    await m.newsDraftRepository.markFacts(story.article.id, mark, true, [])
    noQuota()

    expect(await pending()).toContain(id)
    await m.composeStory(id)

    const after = await rows(id)
    expect(after.composedBy).toBe('template')
    expect(after.title).not.toBe('Told from old facts')
    expect(await pending()).not.toContain(id)
    await m.composeStory(id)
    expect(m.writer()).not.toHaveBeenCalled()
  })

  it('counts as stored only the rows it wrote, and writes them once', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Same answer'))
    const ids = [await m.story('one'), await m.story('two')]
    const run = async () => (await m.composePending({ limit: 20 })).results
    const stored = async () =>
      (await run()).filter(({ status }) => status === 'stored')

    const written = await stored()
    expect(written.map(({ storyId }) => storyId)).toEqual(
      expect.arrayContaining(ids)
    )
    for (const { storyId } of written) {
      expect(await m.stored(storyId)).toHaveLength(1)
    }
    const calls = m.writer().mock.calls.length
    const before = await rows(ids[0])
    // The same answer again for changed facts still is a row written, once.
    await moveFacts(ids[0], '2027-09-09')
    expect(await stored()).toHaveLength(1)
    expect((await rows(ids[0])).updatedAt).not.toEqual(before.updatedAt)
    expect(await stored()).toEqual([])
    expect(m.writer()).toHaveBeenCalledTimes(calls + 1)
  })

  it('asks no model again after a draft that could not be stored', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Lost'))
    const id = await m.story('refused')
    vi.spyOn(m.newsDraftRepository, 'insertDraft').mockRejectedValueOnce(
      new Error('refused')
    )
    await expect(m.composeStory(id)).rejects.toThrow('refused')
    expect(await pending()).toContain(id)
    await m.composeStory(id)

    expect(m.writer()).toHaveBeenCalledTimes(1)
    expect((await rows(id)).composedBy).toBe('template')
    expect(await pending()).not.toContain(id)
  })
})
