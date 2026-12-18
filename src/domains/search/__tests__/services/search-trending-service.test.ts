/**
 * Tests for {@link searchTrendingService}.
 *
 * @module domains/search/__tests__/services/search-trending-service
 * @remarks
 * The cache primitives are spied (`withStaleCache` is real); the stats repository is
 * mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const { cacheGet, cacheSet } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet }))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

const { listTopSince } = vi.hoisted(() => ({ listTopSince: vi.fn() }))
vi.mock('@search/repositories/search-query-stats', () => ({
  searchQueryStatsRepository: { listTopSince },
}))

const { searchTrendingService } = await import(
  '@search/services/search-trending'
)
const {
  SEARCH_QUERY_MIN_RUNS,
  TRENDING_SEARCH_SCAN_FACTOR,
  TRENDING_SEARCH_WINDOW_DAYS,
} = await import('@search/constants')
const { CacheTtl } = await import('@lib/cache/ttl')

const DAY_MS = 86_400_000

describe('searchTrendingService.list', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    cacheGet.mockResolvedValue(null)
    listTopSince.mockResolvedValue([
      { path: '/search/anime/q-frieren', runs: 9 },
      { path: '/search/anime/q-frieren/genre-drama', runs: 7 },
      { path: '/search/anime/genre-action', runs: 6 },
      { path: '/search/characters/q-nami', runs: 5 },
      { path: '/search/manga/q-one-piece', runs: 3 },
    ])
  })

  it('keeps plain text searches, most run first', async () => {
    const { value } = await searchTrendingService.list(8)

    expect(value).toEqual([
      { type: 'anime', query: 'frieren', href: '/search/anime/q-frieren' },
      { type: 'characters', query: 'nami', href: '/search/characters/q-nami' },
      { type: 'manga', query: 'one piece', href: '/search/manga/q-one-piece' },
    ])
  })

  it('reads the recent window with the indexing run floor', async () => {
    const before = Date.now()
    await searchTrendingService.list(4)

    const [{ since, minRuns, limit }] = listTopSince.mock.calls[0]
    expect(minRuns).toBe(SEARCH_QUERY_MIN_RUNS)
    expect(limit).toBe(4 * TRENDING_SEARCH_SCAN_FACTOR)
    const windowMs = before - (since as Date).getTime()
    expect(Math.round(windowMs / DAY_MS)).toBe(TRENDING_SEARCH_WINDOW_DAYS)
  })

  it('returns at most `limit` entries', async () => {
    const { value } = await searchTrendingService.list(2)
    expect(value).toHaveLength(2)
  })

  it('caches the list under the versioned trending key', async () => {
    await searchTrendingService.list(8)

    expect(cacheGet).toHaveBeenCalledWith('search:trending:v1:8')
    expect(cacheSet).toHaveBeenCalledWith(
      'search:trending:v1:8',
      expect.any(Array),
      { ttlSeconds: CacheTtl.Medium }
    )
    expect(cacheSet).toHaveBeenCalledWith(
      'search:trending:v1:8:stale',
      expect.any(Array),
      { ttlSeconds: CacheTtl.Stale }
    )
  })

  it('answers empty and uncached when the counter cannot be read', async () => {
    listTopSince.mockRejectedValueOnce(new Error('db down'))

    const { value } = await searchTrendingService.list(8)

    expect(value).toEqual([])
    expect(cacheSet).not.toHaveBeenCalled()
  })
})
