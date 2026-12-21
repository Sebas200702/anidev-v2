/**
 * Cache of the catalog-wide filter option counts.
 *
 * @module domains/search/cache/search-facets/cache
 * @remarks **Key:** `search:facet-counts:v<N>:{anime|manga}` (no user input); a day, with a 30 d stale copy.
 */
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import type { TitleFacetCounts } from '@search/repositories/search-facets'

/** Option counts of one catalog's filters. */
export const facetCountsCache = defineCache<
  TitleFacetCounts,
  [type: 'anime' | 'manga']
>({
  key: (type) =>
    `search:facet-counts:v${CACHE_VERSIONS.searchFacetCounts}:${type}`,
  ttl: CacheTtl.Long,
})
