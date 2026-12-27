/**
 * The composer against a real Postgres and Dragonfly, with a fake writer.
 */
import { newsArticle } from '@db/schemas/news-article'
import { newsSignal } from '@db/schemas/news-signal'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { answer, facts } from './composer-fakes'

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

const load = async () => ({
  ...(await import('@db/client')),
  ...(await import('@ai/agents/news-writer/agent')),
  ...(await import('@news/services/composer')),
  ...(await import('@news/repositories/news-draft')),
  s: await import('./support'),
})

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('news composer on PostgreSQL', () => {
  let m: Awaited<ReturnType<typeof load>>
  const writer = () => vi.mocked(m.writeNewsArticle)

  const link = (entityId: number, isMain = true) => ({
    storyId: 0,
    entityType: 'anime' as const,
    entityId,
    confidence: 1,
    isMain,
  })
  const story = async (path: string, entityId = m.s.SAFE) => {
    const id = await m.s.addStory([link(entityId)])
    await m.s.addSignal(id, `https://example.test/${path}`, facts)
    return id
  }
  const stored = (storyId: number) =>
    m.db.select().from(newsArticle).where(eq(newsArticle.storyId, storyId))

  beforeAll(async () => {
    m = await load()
    await m.s.removeRows()
    await m.s.seedCatalog()
  })
  afterAll(() => m.s.removeRows())

  it('writes one draft when two calls run at once', async () => {
    writer()
      .mockReset()
      .mockImplementation(async () => {
        await new Promise((done) => setTimeout(done, 100))
        return answer('Same headline')
      })
    const id = await story('race')

    const results = await Promise.all([m.composeStory(id), m.composeStory(id)])

    expect(results.map((r) => r.status).sort()).toEqual(['skipped', 'stored'])
    expect(writer()).toHaveBeenCalledTimes(1)
    const rows = await stored(id)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      status: 'draft',
      language: 'en',
      composedBy: 'model',
      modelName: 'fake/writer',
      publishedAt: null,
      approvedAt: null,
    })
  })

  it('gives two stories with one headline their own slugs', async () => {
    writer().mockReset().mockResolvedValue(answer('Twin headline'))
    const [a, b] = [await story('twin-a'), await story('twin-b')]

    await Promise.all([m.composeStory(a), m.composeStory(b)])

    const slugs = [...(await stored(a)), ...(await stored(b))].map(
      (row) => row.slug
    )
    expect(new Set(slugs).size).toBe(2)
    expect(slugs).toContain('twin-headline')
  })

  it('never links an adult entry into the input', async () => {
    writer().mockReset().mockResolvedValue(answer('Adult link'))

    await m.composeStory(await story('adult', m.s.ADULT))

    expect(writer().mock.calls[0][0].catalog).toEqual([])
    expect(JSON.stringify(writer().mock.calls[0][0])).not.toContain(
      'News adult'
    )
  })

  it('recomposes a model draft but not an edited one', async () => {
    writer().mockReset().mockResolvedValue(answer('First take'))
    const id = await story('recompose')
    await m.composeStory(id)
    writer().mockResolvedValue(answer('Second take'))

    expect(await m.recomposeStory(id)).toMatchObject({
      status: 'stored',
      slug: 'second-take',
    })

    await m.db
      .update(newsArticle)
      .set({ composedBy: 'person' })
      .where(eq(newsArticle.storyId, id))
    expect(await m.recomposeStory(id)).toMatchObject({
      reason: 'not-replaceable',
    })
  })

  it('leaves a draft that changed while it was written', async () => {
    writer().mockReset().mockResolvedValue(answer('Before'))
    const id = await story('changed')
    await m.composeStory(id)
    writer().mockImplementation(async () => {
      await m.db
        .update(newsArticle)
        .set({ title: 'Edited', updatedAt: new Date() })
        .where(eq(newsArticle.storyId, id))
      return answer('After')
    })

    expect(await m.recomposeStory(id)).toMatchObject({ reason: 'changed' })
    expect((await stored(id))[0].title).toBe('Edited')
  })

  it('takes pending stories newest first, up to the limit', async () => {
    writer().mockReset().mockResolvedValue(answer('Pending'))
    await story('older')
    const newest = await story('newer')

    const run = await m.composePending({ limit: 1 })

    expect(run.results).toMatchObject([{ storyId: newest, status: 'stored' }])
  })
  it('holds a story without facts and takes it up when they arrive', async () => {
    writer().mockReset().mockResolvedValue(answer('Arrived'))
    const id = await m.s.addStory([link(m.s.SAFE)])
    await m.s.addSignal(id, 'https://example.test/thin', { dates: ['2027'] })

    expect(await m.composeStory(id)).toMatchObject({ needsFacts: true })
    expect((await stored(id))[0]).toMatchObject({
      status: 'draft',
      doubts: expect.arrayContaining([{ code: 'no-facts' }]),
    })
    const pending = () => m.newsDraftRepository.pendingStoryIds(50)
    expect(await pending()).not.toContain(id)

    await m.s.addSignal(id, 'https://example.test/full', facts)
    expect(await pending()).toContain(id)
    expect(await m.composeStory(id)).toMatchObject({ composedBy: 'model' })
    expect(writer()).toHaveBeenCalledTimes(1)
  })

  const rows = async (id: number) => (await stored(id))[0]
  const moveFacts = (id: number, date: string) =>
    m.db
      .update(newsSignal)
      .set({ facts: { ...facts, dated: [`premiere|${date}|News safe`] } })
      .where(eq(newsSignal.storyId, id))
  const pending = () => m.newsDraftRepository.pendingStoryIds(50)

  it('writes an untouched draft again, once per change of facts', async () => {
    writer().mockReset().mockResolvedValue(answer('First facts'))
    const id = await story('moved')
    await m.composeStory(id)
    expect(await pending()).not.toContain(id)

    await moveFacts(id, '2027-05-05')
    expect(await pending()).toContain(id)
    expect(await m.composeStory(id)).toMatchObject({ status: 'stored' })
    expect(await pending()).not.toContain(id)
    await m.composeStory(id)
    expect(writer()).toHaveBeenCalledTimes(2)
  })

  it('only warns on a draft a person asked to rewrite', async () => {
    writer().mockReset().mockResolvedValue(answer('Asked'))
    const id = await story('asked')
    await m.composeStory(id)
    await m.recomposeStory(id)
    const before = await rows(id)

    await moveFacts(id, '2027-06-06')
    await m.composeStory(id)

    const after = await rows(id)
    expect(writer()).toHaveBeenCalledTimes(2)
    expect(after.title).toBe(before.title)
    expect(after.updatedAt).toEqual(before.updatedAt)
    expect(after.doubts).toEqual(
      expect.arrayContaining([{ code: 'facts-changed' }])
    )
    expect(await pending()).not.toContain(id)
  })
})
