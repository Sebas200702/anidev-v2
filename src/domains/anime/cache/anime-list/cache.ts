/**
 * Paginated anime list responses.
 *
 * @module domains/anime/cache/anime-list/cache
 * @remarks
 * Keys are the prefix (`anime:list:v{N}`, version inside the prefix) plus the stable JSON of the
 * normalized filters (property order matters). A cached `{ list, total }` is a hit even when
 * `list` is empty; `null` is a miss.
 */
import { defineCache } from '@lib/cache/define-cache'
import { stableStringify } from '@lib/cache/stable-stringify'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeCard, AnimeFilters } from '@anime/types'
import type { AnimeListCacheValue } from './types'

/** Fields that change which rows a page shows, never how many match. */
const TOTAL_IGNORED_FIELDS = ['page', 'limit', 'sort', 'order'] as const

/** Page of a filtered list with its total; Medium TTL limits stale totals. */
export const animeListCache = defineCache<
  AnimeListCacheValue,
  [filters: AnimeFilters]
>({
  key: (filters) => `${CacheKeyPrefix.AnimeList}:${stableStringify(filters)}`,
  ttl: CacheTtl.Medium,
})

/** Count of a filter set, shared by every page of one search; Medium TTL. */
export const animeListTotalCache = defineCache<number, [filters: AnimeFilters]>(
  {
    key: (filters) => {
      const counted: Record<string, unknown> = { ...filters }
      for (const field of TOTAL_IGNORED_FIELDS) delete counted[field]
      return `${CacheKeyPrefix.AnimeList}:total:${stableStringify(counted)}`
    },
    ttl: CacheTtl.Medium,
  }
)

/** Cards of a page without the total (`{listKey}:items`); Long TTL, home shelves sample outside it. */
export const animeListItemsCache = defineCache<
  AnimeCard[],
  [filters: AnimeFilters]
>({
  key: (filters) => `${animeListCache.key(filters)}:items`,
  ttl: CacheTtl.Long,
})
