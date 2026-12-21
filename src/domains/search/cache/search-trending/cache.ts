/**
 * Cache of the trending searches list.
 *
 * @module domains/search/cache/search-trending/cache
 * @remarks **Key:** `search:trending:v<N>:<limit>`; {@link CacheTtl.Medium}, 30 d stale copy.
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import type { TrendingSearch } from '@search/schemas/search-trending-schema'

/** Trending searches for one `limit`. */
export const searchTrendingCache = defineCache<TrendingSearch[]>({
  prefix: CacheKeyPrefix.SearchTrending,
  ttl: CacheTtl.Medium,
})
