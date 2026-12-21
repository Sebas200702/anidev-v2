/**
 * Cache of the About page catalog sizes.
 *
 * @module domains/search/cache/catalog-stats/cache
 * @remarks **Key:** `search:catalog-stats:v<N>` (no user input); a day, with a 30 d stale copy.
 */
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import type { CatalogCounts } from '@search/repositories/catalog-stats'

/** Display-ready counts of every catalog. */
export const catalogStatsCache = defineCache<CatalogCounts, []>({
  key: () => `search:catalog-stats:v${CACHE_VERSIONS.catalogStats}`,
  ttl: CacheTtl.Long,
})
