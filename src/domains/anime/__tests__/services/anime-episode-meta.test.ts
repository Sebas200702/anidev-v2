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
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  getEpisodeByNumber: vi.fn(),
  assertAnimeExists: vi.fn(),
  map: vi.fn(),
}))

vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: m.cacheGet,
  cacheSet: m.cacheSet,
}))
vi.mock('@anime/repositories/anime-episodes', () => ({
  animeEpisodesRepository: {
    getEpisodeByNumber: m.getEpisodeByNumber,
    getReleaseContext: vi.fn(async () => undefined),
  },
}))
vi.mock('@anime/utils/anime-known/util', () => ({
  assertAnimeExists: m.assertAnimeExists,
}))
vi.mock('@anime/mappers/anime-episode', () => ({
  mapAnimeEpisodeDetail: m.map,
}))

const { loadEpisodeMeta } = await import(
  '@anime/services/anime-episodes/episode-meta'
)
const { CacheTtl } = await import('@lib/cache/config')

beforeEach(() => {
  vi.resetAllMocks()
  m.cacheGet.mockResolvedValue(null)
})

describe('loadEpisodeMeta cache wiring', () => {
  it('reads and writes the fresh copy under the episode key', async () => {
    m.getEpisodeByNumber.mockResolvedValue({ row: 1 })
    m.map.mockReturnValue({ n: 3 })
    await loadEpisodeMeta(5, 3)
    expect(m.cacheGet).toHaveBeenCalledWith('anime:episode:v3:5:3')
    expect(m.cacheSet).toHaveBeenCalledWith(
      'anime:episode:v3:5:3',
      { n: 3 },
      {
        ttlSeconds: CacheTtl.Long,
      }
    )
  })

  it('keeps the stale copy under the `:stale` twin for the stale TTL', async () => {
    m.getEpisodeByNumber.mockResolvedValue({ row: 1 })
    m.map.mockReturnValue({ n: 3 })
    await loadEpisodeMeta(5, 3)
    expect(m.cacheSet).toHaveBeenCalledWith(
      'anime:episode:v3:5:3:stale',
      { n: 3 },
      { ttlSeconds: CacheTtl.Stale }
    )
  })
})

describe('loadEpisodeMeta compute', () => {
  it('maps the episode row after checking the anime exists', async () => {
    m.getEpisodeByNumber.mockResolvedValue({ row: 1 })
    m.map.mockReturnValue({ mapped: true })
    await expect(loadEpisodeMeta(5, 3)).resolves.toEqual({
      value: { mapped: true },
      isStale: false,
    })
    expect(m.assertAnimeExists).toHaveBeenCalledWith(5)
    expect(m.getEpisodeByNumber).toHaveBeenCalledWith(5, 3)
  })

  it('throws episode not found for a missing row', async () => {
    m.getEpisodeByNumber.mockResolvedValue(undefined)
    await expect(loadEpisodeMeta(5, 99)).rejects.toMatchObject({
      code: expect.stringContaining('NOT_FOUND'),
    })
  })

  it('does not read the episode of a missing anime', async () => {
    m.assertAnimeExists.mockRejectedValue(new Error('anime missing'))
    await expect(loadEpisodeMeta(5, 3)).rejects.toThrow('anime missing')
    expect(m.getEpisodeByNumber).not.toHaveBeenCalled()
  })
})
