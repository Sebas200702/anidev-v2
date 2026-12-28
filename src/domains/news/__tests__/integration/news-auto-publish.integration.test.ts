/**
 * The gate on PostgreSQL: decided and published inside the storing lock.
 */
import { newsArticle, newsStory, newsStoryEntity } from '@db/schemas'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { facts } from './composer-fakes'
import {
  authored,
  claim,
  director,
  page,
} from '@news/__tests__/services/gate-fakes'

const env = vi.hoisted(() => ({
  NODE_ENV: 'test',
  DATABASE_URL: process.env.DATABASE_URL,
  REDIS_URL: process.env.REDIS_URL,
  APP_BASE_URL: 'http://127.0.0.1:4321',
  NEWS_AUTO_PUBLISH: 'true',
}))
vi.mock('@config/env', () => ({ env }))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: vi.fn() }))
vi.mock('@ai/agents/news-checker', async () => ({
  checkNewsArticle: (
    await import('@news/__tests__/services/gate-fakes')
  ).answers(),
}))
vi.mock('@news/services/news-artwork/service', () => ({
  newsArtworkService: {
    options: async () => [{ id: 8, type: 'banner', url: '/b' }],
    context: async () => null,
  },
}))

vi.mock('@news/services/source-pages', () => ({
  readSourcePages: async () => ({ pages: [page], isSuspicious: false }),
  hasArticlePage: () => true,
  OUTLET_HOSTS: [],
}))
vi.mock('@ai/agents/news-author', () => ({ authorNewsArticle: vi.fn() }))

const authoredAnswer = () => ({
  ...authored([claim, director]),
  attempts: 1,
  requests: 1,
  usage: {} as never,
  latencyMs: 1,
})

const load = async () => ({
  ...(await import('@db/client')),
  ...(await import('@ai/agents/news-author')),
  ...(await import('@news/services/composer')),
  s: await import('./support'),
})

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('automatic publication on PostgreSQL', () => {
  let m: Awaited<ReturnType<typeof load>>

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
      const url = `https://example.test/auto-${crypto.randomUUID()}`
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
    vi.mocked(m.authorNewsArticle).mockImplementation(async () =>
      authoredAnswer()
    )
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
    vi.mocked(m.authorNewsArticle).mockImplementationOnce(async () => {
      await m.s.addSignal(id, `https://example.test/late-${id}`, facts)
      return authoredAnswer()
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

  it.each([
    ['a doubtful link', 0.75],
    ['an entry chosen among candidates', 0.85],
  ])('publishes without %s, and says why', async (_, confidence) => {
    const id = await story()
    await m.db
      .update(newsStoryEntity)
      .set({ confidence })
      .where(eq(newsStoryEntity.storyId, id))

    await m.composeStory(id)

    const row = await stored(id)
    expect(row).toMatchObject({ status: 'published', approvedVia: 'system' })
    expect(row.doubts).toEqual([
      {
        code: 'no-entry',
        detail: expect.stringContaining('is only likely (0.85)'),
      },
      expect.objectContaining({ code: 'read-from' }),
    ])
    // Even the unsure one is chosen first, by its title. Its picture and its lists are of that entry.
    const kinds = (row.body as { type: string }[]).map(({ type }) => type)
    expect(kinds).not.toContain('artwork')
    expect(kinds).not.toContain('catalog')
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
