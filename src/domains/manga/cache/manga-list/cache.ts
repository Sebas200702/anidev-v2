/**
 * Caches of paginated printed-media (manga) list responses.
 *
 * @module domains/manga/cache/manga-list/cache
 * @remarks
 * Keys: `manga:list:v<mangaList>:{stableStringify(filters)}` and the same plus `:items`.
 */
import { stableStringify } from '@lib/cache/stable-stringify'
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import type { MangaCard, MangaFilters } from '@manga/types'

/** Cached payload for a filtered printed-media list query. */
export interface MangaListCacheValue {
  /** Mapped card rows for the current page */
  list: MangaCard[]
  /** Total distinct rows matching filters (all pages) */
  total: number
}

const listKey = (filters: MangaFilters) =>
  `manga:list:v${CACHE_VERSIONS.mangaList}:${stableStringify(filters)}`

/** Cache of `{ list, total }` pages, keyed by the full normalized filters. */
export const mangaListCache = defineCache<MangaListCacheValue, [MangaFilters]>({
  key: listKey,
  ttl: CacheTtl.Medium,
})

/** Cache of the `MangaCard[]` pool without total (shelves), kept {@link CacheTtl.Long}. */
export const mangaListItemsCache = defineCache<MangaCard[], [MangaFilters]>({
  key: (filters) => `${listKey(filters)}:items`,
  ttl: CacheTtl.Long,
})
