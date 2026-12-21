/**
 * Cache of the quick-search All tab answer.
 *
 * @module domains/search/cache/search-all/cache
 * @remarks **Key:** `search:all:v<N>:<stable query JSON>`; {@link CacheTtl.Medium}, 30 d stale copy.
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { stableStringify } from '@lib/cache/stable-stringify'
import type {
  CatalogSearchAllGroup,
  CatalogSearchAllQuery,
} from '@search/schemas/catalog-search-all-schema'

/** Groups of one `{ q, limit }` query. */
export const catalogSearchAllCache = defineCache<
  CatalogSearchAllGroup[],
  [query: CatalogSearchAllQuery]
>({
  key: (query) => `${CacheKeyPrefix.SearchAll}:${stableStringify(query)}`,
  ttl: CacheTtl.Medium,
})
