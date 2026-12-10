/**
 * Response-schema tests for the enriched cards of `GET /api/search`.
 *
 * @module pages/api/search/__tests__/search-route-cards
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    LOG_LEVEL: 'silent',
  },
}))

const { search } = vi.hoisted(() => ({ search: vi.fn() }))
vi.mock('@search/services/catalog-search', () => ({
  catalogSearchService: { search },
}))

const { GET } = await import('../index')

const call = (qs: string) =>
  GET({
    request: new Request(`http://localhost/api/search${qs}`),
    params: {},
    locals: {},
  } as never)

describe('GET /api/search cards', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    [
      'artists',
      {
        id: 7,
        name: 'YOASOBI',
        malId: null,
        songs: 20,
        anime: 11,
        imageUrl: null,
        topSong: { title: 'Yuusha', animeTitle: 'Sousou no Frieren' },
      },
    ],
    [
      'staff',
      {
        malId: 1,
        name: 'Yoko Kanno',
        imageUrl: 'http://localhost:4321/media/staff/1/poster/small',
        favorites: 10,
        voiceRoles: 0,
        credits: 120,
        birthday: '1963-03-18',
        kind: 'staff',
      },
    ],
    [
      'studios',
      {
        malId: 569,
        name: 'MAPPA',
        works: 90,
        established: 'Jun 14, 2011',
        role: 'studio',
        imageUrl: '/media/studio/569/logo',
      },
    ],
    [
      'magazines',
      {
        malId: 11,
        name: 'LaLa',
        works: 265,
        publisher: null,
        topManga: { malId: 1, title: 'Natsume Yuujinchou' },
        imageUrl: null,
      },
    ],
    [
      'characters',
      {
        malId: 184947,
        name: 'Frieren',
        nameKanji: 'フリーレン',
        imageUrl: 'http://localhost:4321/media/character/184947/poster/small',
        favorites: 10,
        role: 'Main',
        anime: { malId: 52991, title: 'Sousou no Frieren' },
        animeCount: 2,
        voiceActors: [{ name: 'Tanezaki, Atsumi', language: 'Japanese' }],
      },
    ],
    [
      'anime',
      {
        malId: 52991,
        title: 'Sousou no Frieren',
        year: 2023,
        status: 'Finished Airing',
        score: 9.3,
        type: 'TV',
        imageUrl: 'http://localhost:4321/media/anime/52991/poster/large',
        smallImageUrl: 'http://localhost:4321/media/anime/52991/poster/small',
        altImageText: 'Sousou no Frieren',
        titleEnglish: "Frieren: Beyond Journey's End",
        season: 'fall',
        episodes: 28,
        rank: 1,
        studio: 'Madhouse',
      },
    ],
  ])('returns %s cards that match the response schema', async (type, card) => {
    search.mockResolvedValue({
      value: { type, list: [card], total: 1 },
      isStale: false,
    })
    const response = await call(`?q=yoko&type=${type}`)

    expect(response.status).toBe(200)
    expect((await response.json()).data).toEqual([card])
  })
})
