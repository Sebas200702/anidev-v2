import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost',
  },
}))
const mocks = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  getCard: vi.fn(),
  getMusic: vi.fn(),
}))
vi.mock('@anime/cache/anime-full', () => ({
  animeFullCache: { get: mocks.cacheGet },
}))
vi.mock('@anime/repositories/og-anime-card', () => ({
  ogAnimeCardRepository: { getCard: mocks.getCard },
}))
vi.mock('@music/services/anime-music', () => ({
  getMusicByAnimeId: mocks.getMusic,
}))

const { ogAnimeCardService } = await import('@anime/services/og-anime-card')

const row = {
  title: 'Cowboy Bebop',
  type: 'TV',
  status: null,
  season: null,
  year: null,
  episodes: 26,
  score: null,
  rank: null,
  rating: null,
  source: null,
  genres: ['Action'],
  studios: ['Sunrise'],
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.cacheGet.mockResolvedValue(null)
})

describe('ogAnimeCardService.getCard', () => {
  it('costs no query when the page already cached the full payload', async () => {
    mocks.cacheGet.mockResolvedValue({
      title: 'Cowboy Bebop',
      type: 'TV',
      status: 'Finished Airing',
      season: 'spring',
      year: 1998,
      episodes: 26,
      score: 8.75,
      rank: 41,
      rating: 'R',
      source: 'Original',
      genres: [{ name: 'Action', malId: 1 }],
      producers: [
        { name: 'Sunrise', role: 'studio', malId: 14 },
        { name: 'Bandai', role: 'licensor', malId: 2 },
      ],
      music: { openings: [], endings: [] },
    })
    const card = await ogAnimeCardService.getCard(1)
    expect(mocks.getCard).not.toHaveBeenCalled()
    expect(mocks.getMusic).not.toHaveBeenCalled()
    expect(card).toMatchObject({ genres: ['Action'], studios: ['Sunrise'] })
  })

  it('reads one narrow row on a miss, with the full payload defaults', async () => {
    mocks.getCard.mockResolvedValue(row)
    const card = await ogAnimeCardService.getCard(1)
    expect(mocks.getCard).toHaveBeenCalledTimes(1)
    expect(mocks.getMusic).not.toHaveBeenCalled()
    expect(card).toMatchObject({
      status: 'Unknown',
      year: 0,
      season: null,
      score: null,
      studios: ['Sunrise'],
    })
    expect(card.music).toBeUndefined()
  })

  it('loads the music themes only when asked', async () => {
    mocks.getCard.mockResolvedValue(row)
    mocks.getMusic.mockResolvedValue({ value: [], isStale: false })
    const card = await ogAnimeCardService.getCard(1, { withMusic: true })
    expect(mocks.getMusic).toHaveBeenCalledWith(1)
    expect(card.music).toEqual({ openings: [], endings: [] })
  })

  it('throws not found for a missing or adult anime', async () => {
    mocks.getCard.mockResolvedValue(null)
    await expect(ogAnimeCardService.getCard(9)).rejects.toMatchObject({
      code: 'ANIME_NOT_FOUND',
    })
  })
})
