/**
 * Stale-while-error caches of the studio and magazine searches.
 *
 * @module domains/search/cache/search-producers/cache
 * @remarks Share the producer list prefix and a day-long TTL: credits only change with catalog ingestion.
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { stableStringify } from '@lib/cache/stable-stringify'
import { SEARCH_PRODUCERS_CACHE_SCOPE } from '@search/constants'
import type {
  MagazineSearchQuery,
  StudioSearchQuery,
} from '@search/repositories/search-producers'
import type {
  MagazineSearchCard,
  StudioSearchCard,
} from '@search/services/catalog-search/types'

const keyOf = (kind: string, query: object) =>
  `${CacheKeyPrefix.ProducerList}:${SEARCH_PRODUCERS_CACHE_SCOPE}:${kind}:${stableStringify(query)}`

/** Cache of one studios search page. */
export const searchStudiosCache = defineCache<
  { list: StudioSearchCard[]; total: number },
  [query: StudioSearchQuery]
>({ key: (query) => keyOf('studios', query), ttl: CacheTtl.Long })

/** Cache of one magazines search page. */
export const searchMagazinesCache = defineCache<
  { list: MagazineSearchCard[]; total: number },
  [query: MagazineSearchQuery]
>({ key: (query) => keyOf('magazines', query), ttl: CacheTtl.Long })
