/**
 * Trending searches for the quick-search empty state.
 *
 * @module domains/search/services/search-trending/service
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import {
  SEARCH_QUERY_MIN_RUNS,
  TRENDING_SEARCH_SCAN_FACTOR,
  TRENDING_SEARCH_WINDOW_DAYS,
} from '@search/constants'
import { searchQueryStatsRepository } from '@search/repositories/search-query-stats'
import {
  type TrendingSearch,
  searchTrendingResultSchema,
} from '@search/schemas/search-trending-schema'
import { logger } from '@utils/logger-util'
import { toTrendingSearch } from './helpers'

const DAY_MS = 86_400_000

const readTrending = async (limit: number): Promise<TrendingSearch[]> => {
  const rows = await searchQueryStatsRepository.listTopSince({
    since: new Date(Date.now() - TRENDING_SEARCH_WINDOW_DAYS * DAY_MS),
    minRuns: SEARCH_QUERY_MIN_RUNS,
    limit: limit * TRENDING_SEARCH_SCAN_FACTOR,
  })
  return rows
    .flatMap(({ path }) => toTrendingSearch(path) ?? [])
    .slice(0, limit)
}

/**
 * Most run text searches of the last {@link TRENDING_SEARCH_WINDOW_DAYS} days.
 *
 * @remarks
 * Built from the anonymous `search_query_stats` counter: only plain text
 * searches (one `q-` segment, no facets) run at least
 * {@link SEARCH_QUERY_MIN_RUNS} times, so a one-off query never shows. The
 * list is a nicety: a counter failure answers empty and is not cached.
 * Cached for {@link CacheTtl.Medium} under {@link CacheKeyPrefix.SearchTrending}.
 */
export const searchTrendingService = {
  /**
   * @param limit - Entries to return (validated `1–12`)
   * @returns `{ value, isStale }` — most run first
   */
  async list(limit: number): Promise<StaleResult<TrendingSearch[]>> {
    const key = `${CacheKeyPrefix.SearchTrending}:${limit}`
    let hasFailed = false
    return withStaleCache<TrendingSearch[]>({
      key,
      staleKey: `${key}:stale`,
      getCache: () => cacheGet<TrendingSearch[]>(key),
      getStaleCache: (staleKey) => cacheGet<TrendingSearch[]>(staleKey),
      setCache: (_, value) =>
        cacheSet(key, value, { ttlSeconds: CacheTtl.Medium }),
      setStaleCache: (staleKey, value) =>
        cacheSet(staleKey, value, { ttlSeconds: CacheTtl.Stale }),
      shouldCache: () => !hasFailed,
      schema: searchTrendingResultSchema,
      compute: async () => {
        try {
          return await readTrending(limit)
        } catch (error) {
          hasFailed = true
          logger.warn({ err: error }, 'trending searches unavailable')
          return []
        }
      },
    })
  },
}
