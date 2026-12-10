/**
 * Tests for {@link searchTrendingService}.
 *
 * @module domains/search/__tests__/services/search-trending-service
 * @remarks
 * `withStaleCache` runs `compute` (cache hooks spied); the stats repository is
 * mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as cacheModule from '@lib/cache'
import { asStaleCacheMock } from '@shared/__tests__/helpers/cache-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.staleCacheModule()
  )
)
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
const cache = asStaleCacheMock(cacheModule)

const DAY_MS = 86_400_000

describe('searchTrendingService.list', () => {
  beforeEach(() => {
    vi.clearAllMocks()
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
    const { value } = await searchTrendingService.list(8)

    const { key, shouldCache } = cache.withStaleCache.mock.calls[0][0]
    expect(key).toBe('search:trending:v1:8')
    expect(shouldCache(value)).toBe(true)
  })

  it('answers empty and uncached when the counter cannot be read', async () => {
    listTopSince.mockRejectedValueOnce(new Error('db down'))

    const { value } = await searchTrendingService.list(8)

    expect(value).toEqual([])
    const { shouldCache } = cache.withStaleCache.mock.calls[0][0]
    expect(shouldCache(value)).toBe(false)
  })
})
