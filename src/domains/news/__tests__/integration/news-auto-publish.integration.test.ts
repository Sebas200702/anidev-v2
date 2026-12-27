/**
 * The gate on PostgreSQL: decided and published inside the storing lock.
 */
import { newsArticle, newsStory, newsStoryEntity } from '@db/schemas'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { answer, facts } from './composer-fakes'
import { claim, director, page } from '@news/__tests__/services/gate-fakes'

const env = vi.hoisted(() => ({
  NODE_ENV: 'test',
  DATABASE_URL: process.env.DATABASE_URL,
  REDIS_URL: process.env.REDIS_URL,
  APP_BASE_URL: 'http://127.0.0.1:4321',
  NEWS_AUTO_PUBLISH: 'true',
}))
vi.mock('@config/env', () => ({ env }))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: vi.fn() }))
vi.mock('@ai/agents/news-checker', () => ({
  checkNewsArticle: async () => ({
    ok: true,
    provider: 'cloudflare',
    output: { agrees: true, wrong: [] },
  }),
}))
vi.mock('@news/services/news-artwork/service', () => ({
  newsArtworkService: {
    options: async () => [{ id: 8, type: 'banner', url: '/b' }],
  },
}))

vi.mock('@news/services/source-pages', () => ({
  readSourcePages: async () => ({ pages: [page], isSuspicious: false }),
  hasArticlePage: () => true,
  OUTLET_HOSTS: [],
}))
vi.mock('@ai/agents/news-reader', () => ({
  readNewsSources: async () => ({
    main: claim,
    claims: [claim, director],
    provider: 'groq',
  }),
  readMainClaim: async () => null,
}))

/** Every sentence rests on the work and the date the page gives. */
const clean = () => {
  const told = 'Sousou no Frieren premieres on January 15, 2027'
  const standfirst = `${told}.`
  const body = [{ subheading: null, text: standfirst, factIds: ['f1'] }]
  return { ...answer(told), output: { headline: told, standfirst, body } }
}

const load = async () => ({
  ...(await import('@db/client')),
  ...(await import('@ai/agents/news-writer/agent')),
  ...(await import('@news/services/composer')),
  s: await import('./support'),
})

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('automatic publication on PostgreSQL', () => {
  let m: Awaited<ReturnType<typeof load>>
  let count = 0

  const story = async (outlets = ['Anime Corner', 'MyAnimeList']) => {
    const id = await m.s.addStory([
      {
        storyId: 0,
        entityType: 'anime',
        entityId: m.s.SAFE,
        confidence: 0.9,
        isMain: true,
      },
    ])
    await m.db
      .update(newsStory)
      .set({ type: 'announcement' })
      .where(eq(newsStory.id, id))
    for (const outlet of outlets) {
      const url = `https://example.test/auto-${++count}`
      await m.s.addSignal(id, url, facts, outlet)
    }
    return id
  }
  const stored = async (storyId: number) => {
    const isOfStory = eq(newsArticle.storyId, storyId)
    return (await m.db.select().from(newsArticle).where(isOfStory))[0]
  }

  beforeAll(async () => {
    m = await load()
    await m.s.removeRows()
    await m.s.seedCatalog()
    vi.mocked(m.writeNewsArticle).mockImplementation(async () => clean())
  })
  afterAll(() => m.s.removeRows())

  it('records a system approval, with no account', async () => {
    const id = await story()

    await m.composeStory(id)
    expect((await stored(id)).doubts).toMatchObject([{ code: 'read-from' }])
    expect(await stored(id)).toMatchObject({
      status: 'published',
      approvedVia: 'system',
      approvedBy: null,
      doubts: [{ code: 'read-from' }],
    })
  })

  it('holds a story that gained a source while it was written', async () => {
    const id = await story()
    vi.mocked(m.writeNewsArticle).mockImplementationOnce(async () => {
      await m.s.addSignal(id, `https://example.test/late-${id}`, facts)
      return clean()
    })

    await m.composeStory(id)

    const row = await stored(id)
    expect(row.status).toBe('draft')
    expect(row.doubts).toContainEqual({ code: 'sources-changed' })
  })

  it('needs no second outlet once the page was read', async () => {
    const id = await story(['Anime Corner'])
    await m.composeStory(id)
    expect((await stored(id)).status).toBe('published')
  })

  it('holds a doubtful link', async () => {
    const id = await story()
    await m.db
      .update(newsStoryEntity)
      .set({ confidence: 0.75 })
      .where(eq(newsStoryEntity.storyId, id))

    await m.composeStory(id)

    expect((await stored(id)).doubts).toContainEqual(
      expect.objectContaining({ code: 'no-entry' })
    )
  })

  it('holds an entry chosen among candidates', async () => {
    const id = await story()
    await m.db
      .update(newsStoryEntity)
      .set({ confidence: 0.85 })
      .where(eq(newsStoryEntity.storyId, id))

    await m.composeStory(id)

    const row = await stored(id)
    expect(row.status).toBe('draft')
    expect(row.doubts).toContainEqual(
      expect.objectContaining({ code: 'no-entry' })
    )
  })

  it('stops at ten a day, even for calls at once', async () => {
    const stories: number[] = []
    for (let n = 0; n < 12; n++) stories.push(await story())

    await Promise.all(stories.map((id) => m.composeStory(id)))

    const rows = await m.db
      .select()
      .from(newsArticle)
      .where(eq(newsArticle.approvedVia, 'system'))
    expect(rows).toHaveLength(10)
  })
})
