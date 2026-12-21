/**
 * Cache of the home trending dossier.
 *
 * @module domains/search/cache/home-trending/cache
 * @remarks **Key:** `search:home-trending:v<N>` (one entry for every visitor); {@link CacheTtl.Long}.
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import type { TrendingEntry } from '@search/mappers/home-trending'

/** The dossier, one global entry. */
export const homeTrendingCache = defineCache<TrendingEntry[], []>({
  key: () => CacheKeyPrefix.HomeTrending,
  ttl: CacheTtl.Long,
})
