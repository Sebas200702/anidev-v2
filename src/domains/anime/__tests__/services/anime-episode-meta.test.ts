/**
 * Single episode metadata: cached read with stale fallback, 404 on a miss.
 *
 * @module domains/anime/__tests__/services/anime-episode-meta
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const m = vi.hoisted(() => ({
  withStaleCache: vi.fn(),
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  getEpisode: vi.fn(),
  setEpisode: vi.fn(),
  getEpisodeByNumber: vi.fn(),
  assertAnimeExists: vi.fn(),
  map: vi.fn(),
}))

vi.mock('@lib/cache', () => ({
  withStaleCache: m.withStaleCache,
  cacheGet: m.cacheGet,
  cacheSet: m.cacheSet,
}))
vi.mock('@anime/cache/anime-episodes', () => ({
  animeEpisodesCache: {
    episodeKey: (id: number, n: number) => `ep:${id}:${n}`,
    getEpisode: m.getEpisode,
    setEpisode: m.setEpisode,
  },
}))
vi.mock('@anime/repositories/anime-episodes', () => ({
  animeEpisodesRepository: { getEpisodeByNumber: m.getEpisodeByNumber },
}))
vi.mock('@anime/services/anime-episodes/helpers', () => ({
  assertAnimeExists: m.assertAnimeExists,
}))
vi.mock('@anime/mappers/anime-episode', () => ({
  mapAnimeEpisodeDetail: m.map,
}))

const { loadEpisodeMeta } = await import(
  '@anime/services/anime-episodes/episode-meta'
)
const { CacheTtl } = await import('@lib/cache/config')

const options = () => m.withStaleCache.mock.calls[0][0]

beforeEach(() => {
  vi.resetAllMocks()
  m.withStaleCache.mockResolvedValue({ value: 'x', isStale: false })
})

describe('loadEpisodeMeta cache wiring', () => {
  it('keys by anime and number, with a `:stale` twin', async () => {
    await loadEpisodeMeta(5, 3)
    expect(options().key).toBe('ep:5:3')
    expect(options().staleKey).toBe('ep:5:3:stale')
  })

  it('reads and writes the fresh copy through the episodes cache', async () => {
    await loadEpisodeMeta(5, 3)
    options().getCache()
    options().setCache('ep:5:3', { n: 3 })
    expect(m.getEpisode).toHaveBeenCalledWith(5, 3)
    expect(m.setEpisode).toHaveBeenCalledWith(5, 3, { n: 3 })
  })

  it('keeps the stale copy for the stale TTL', async () => {
    await loadEpisodeMeta(5, 3)
    options().getStaleCache('ep:5:3:stale')
    options().setStaleCache('ep:5:3:stale', { n: 3 })
    expect(m.cacheGet).toHaveBeenCalledWith('ep:5:3:stale')
    expect(m.cacheSet).toHaveBeenCalledWith(
      'ep:5:3:stale',
      { n: 3 },
      { ttlSeconds: CacheTtl.Stale }
    )
  })
})

describe('loadEpisodeMeta compute', () => {
  it('maps the episode row after checking the anime exists', async () => {
    m.getEpisodeByNumber.mockResolvedValue({ row: 1 })
    m.map.mockReturnValue({ mapped: true })
    await loadEpisodeMeta(5, 3)
    await expect(options().compute()).resolves.toEqual({ mapped: true })
    expect(m.assertAnimeExists).toHaveBeenCalledWith(5)
    expect(m.getEpisodeByNumber).toHaveBeenCalledWith(5, 3)
  })

  it('throws episode not found for a missing row', async () => {
    m.getEpisodeByNumber.mockResolvedValue(undefined)
    await loadEpisodeMeta(5, 99)
    await expect(options().compute()).rejects.toMatchObject({
      code: expect.stringContaining('NOT_FOUND'),
    })
  })

  it('does not read the episode of a missing anime', async () => {
    m.assertAnimeExists.mockRejectedValue(new Error('anime missing'))
    await loadEpisodeMeta(5, 3)
    await expect(options().compute()).rejects.toThrow('anime missing')
    expect(m.getEpisodeByNumber).not.toHaveBeenCalled()
  })
})
