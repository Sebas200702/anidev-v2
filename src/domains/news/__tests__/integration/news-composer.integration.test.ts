/**
 * The composer against a real Postgres and Dragonfly, with a fake writer.
 */
import { newsArticle } from '@db/schemas/news-article'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { answer } from './composer-fakes'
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
describe.skipIf(!enabled)('news composer on PostgreSQL', () => {
  let m: Awaited<ReturnType<typeof load>>

  beforeAll(async () => {
    m = await load()
    await m.s.removeRows()
    await m.s.seedCatalog()
  })
  afterAll(() => m.s.removeRows())

  it('writes one draft when two calls run at once', async () => {
    m.writer()
      .mockReset()
      .mockImplementation(async () => {
        await new Promise((done) => setTimeout(done, 100))
        return answer('Same headline')
      })
    const id = await m.story('race')

    const results = await Promise.all([m.composeStory(id), m.composeStory(id)])

    expect(results.map((r) => r.status).sort()).toEqual(['skipped', 'stored'])
    expect(m.writer()).toHaveBeenCalledTimes(1)
    const rows = await m.stored(id)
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
    m.writer().mockReset().mockResolvedValue(answer('Frieren twin headline'))
    const [a, b] = [await m.story('twin-a'), await m.story('twin-b')]

    await Promise.all([m.composeStory(a), m.composeStory(b)])

    const slugs = [...(await m.stored(a)), ...(await m.stored(b))].map(
      (row) => row.slug
    )
    expect(new Set(slugs).size).toBe(2)
    expect(slugs).toContain('frieren-twin-headline')
  })

  it('never links an adult entry into the input', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Adult link'))

    await m.composeStory(await m.story('adult', m.s.ADULT))

    expect(m.writer().mock.calls[0][0].catalog).toEqual([])
    expect(JSON.stringify(m.writer().mock.calls[0][0])).not.toContain(
      'News adult'
    )
  })

  it('recomposes a model draft but not an edited one', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Frieren first take'))
    const id = await m.story('recompose')
    await m.composeStory(id)
    m.writer().mockResolvedValue(answer('Frieren second take'))

    expect(await m.recomposeStory(id)).toMatchObject({
      status: 'stored',
      slug: 'frieren-second-take',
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
    m.writer().mockReset().mockResolvedValue(answer('Before'))
    const id = await m.story('changed')
    await m.composeStory(id)
    m.writer().mockImplementation(async () => {
      await m.db
        .update(newsArticle)
        .set({ title: 'Edited', updatedAt: new Date() })
        .where(eq(newsArticle.storyId, id))
      return answer('After')
    })

    expect(await m.recomposeStory(id)).toMatchObject({ reason: 'changed' })
    expect((await m.stored(id))[0].title).toBe('Edited')
  })

  it('takes pending stories newest first, up to the limit', async () => {
    m.writer().mockReset().mockResolvedValue(answer('Pending'))
    await m.story('older')
    const newest = await m.story('newer')

    const run = await m.composePending({ limit: 1 })

    expect(run.results).toMatchObject([{ storyId: newest, status: 'stored' }])
  })
})
