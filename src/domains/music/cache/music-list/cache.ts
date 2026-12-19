/**
 * Paginated music list caches.
 *
 * @module domains/music/cache/music-list/cache
 * @remarks
 * Key `music:list:v<N>:{stableStringify(filters)}`; the items-only variant appends `:items`.
 * Property order of the filters matters. A cached `{ list, total }` may hold an empty list.
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { stableStringify } from '@lib/cache/stable-stringify'
import type { MusicCard, MusicListFilters } from '@music/types'
import type { MusicListCacheValue } from './types'

const listKey = (filters: MusicListFilters) =>
  `${CacheKeyPrefix.MusicList}:${stableStringify(filters)}`

/** Cache of `{ list, total }` per normalized filter set, fresh for {@link CacheTtl.Medium}. */
export const musicListCache = defineCache<
  MusicListCacheValue,
  [filters: MusicListFilters]
>({ key: listKey, ttl: CacheTtl.Medium })

/** Cache of the count-free `MusicCard[]` page, fresh for {@link CacheTtl.Long}. */
export const musicListItemsCache = defineCache<
  MusicCard[],
  [filters: MusicListFilters]
>({ key: (filters) => `${listKey(filters)}:items`, ttl: CacheTtl.Long })
