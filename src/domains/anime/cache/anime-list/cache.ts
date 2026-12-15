/**
 * Cache helpers for paginated anime list responses.
 *
 * @module domains/anime/cache/anime-list/cache
 * @remarks
 * Read-through cache for filtered list results from
 * {@link animeListService.getAnimeList}. Key includes the full normalized filter
 * object (pagination + facets) via `JSON.stringify`.
 *
 * **Key format:** `anime:list:v3:{stableStringify(filters)}`
 *
 * **TTL:** `CacheTtl.Medium` (3600 s) — list pages are filter-sensitive; one hour
 * limits stale pagination totals while avoiding repeated `selectDistinct` joins.
 *
 * **Null vs miss:** `null` triggers list + count queries; cached value holds
 * `{ list, total }` even when `list` is empty.
 *
 * @see {@link animeListService}
 * @see {@link mapAnimeFilters}
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { stableStringify } from '@lib/cache/stable-stringify'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeFilters } from '@anime/types'
import type { AnimeListCacheValue } from './types'

/** Fields that change which rows a page shows, never how many match. */
const TOTAL_IGNORED_FIELDS = ['page', 'limit', 'sort', 'order'] as const

/**
 * Read-through cache for paginated anime list results keyed by filter set.
 */
export const animeListCache = {
  /**
   * Key of the match count: the filters without pagination or ordering, so
   * every page and sort of one search shares a single count.
   *
   * @param filters - Normalized {@link AnimeFilters}
   * @returns `anime:list:v3:total:` + stable JSON of the remaining filters
   */
  totalKey(filters: AnimeFilters) {
    const counted: Record<string, unknown> = { ...filters }
    for (const field of TOTAL_IGNORED_FIELDS) delete counted[field]
    return `${CacheKeyPrefix.AnimeList}:total:${stableStringify(counted)}`
  },

  /**
   * Builds the Redis cache key for an anime list query.
   *
   * @param filters - Normalized {@link AnimeFilters} (arrays for multi-select facets)
   * @returns `anime:list:v3:` + stable JSON of filters (property order matters)
   *
   * @example
   * ```typescript
   * animeListCache.key({ page: 1, limit: 10, genre: ['Action'] })
   * // 'anime:list:v3:{"page":1,"limit":10,"genre":["Action"]}'
   * ```
   */
  key(filters: AnimeFilters) {
    return `${CacheKeyPrefix.AnimeList}:${stableStringify(filters)}`
  },

  /**
   * Retrieves a cached anime list result.
   *
   * @param filters - Same normalized filters used for `key`
   * @returns `{ list, total }` on hit, `null` on miss
   */
  async get(filters: AnimeFilters): Promise<AnimeListCacheValue | null> {
    return cacheGet<AnimeListCacheValue>(this.key(filters))
  },

  /**
   * Stores a paginated anime list result in Redis.
   *
   * @param filters - Normalized filters
   * @param value - Cards for current page and total count
   */
  async set(filters: AnimeFilters, value: AnimeListCacheValue): Promise<void> {
    return cacheSet<AnimeListCacheValue>(this.key(filters), value, {
      ttlSeconds: CacheTtl.Medium,
    })
  },
}
