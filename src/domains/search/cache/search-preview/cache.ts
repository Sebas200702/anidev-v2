/**
 * Cache of the quick-search preview extras of one record.
 *
 * @module domains/search/cache/search-preview/cache
 * @remarks **Key:** `search:preview:v<N>:<type>:<id>`; {@link CacheTtl.Long}, 30 d stale copy.
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import type {
  SearchPreview,
  SearchPreviewQuery,
} from '@search/schemas/search-preview-schema'

/** Preview of one `{ type, id }` record (`null` is never stored). */
export const searchPreviewCache = defineCache<
  SearchPreview | null,
  [query: SearchPreviewQuery]
>({
  key: ({ type, id }) => `${CacheKeyPrefix.SearchPreview}:${type}:${id}`,
  ttl: CacheTtl.Long,
})
