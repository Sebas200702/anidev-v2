/**
 * Stale-while-error caches of the producer payloads.
 *
 * @module domains/producer/cache/producer-cache/cache
 * @remarks Credits change only with catalog ingestion, so a day-long TTL is safe.
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { stableStringify } from '@lib/cache/stable-stringify'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import type { MagazinePage } from '@producer/services/producer-magazine/types'
import type { StudioPage } from '@producer/services/producer-studio/types'
import type {
  ProducerCard,
  ProducerDetails,
  ProducerListQuery,
} from '@producer/types'

/** Cache of the producer list page. */
export const producerListCache = defineCache<
  { list: ProducerCard[]; total: number },
  [query: ProducerListQuery]
>({
  key: (query) => `${CacheKeyPrefix.ProducerList}:${stableStringify(query)}`,
  ttl: CacheTtl.Long,
})

/** Cache of one producer detail. */
export const producerDetailsCache = defineCache<
  ProducerDetails,
  [malId: number]
>({
  key: (malId) => `${CacheKeyPrefix.ProducerDetails}:${malId}`,
  ttl: CacheTtl.Long,
})

/** Cache of one studio page. */
export const producerStudioPageCache = defineCache<StudioPage, [malId: number]>(
  {
    key: (malId) =>
      `${CacheKeyPrefix.ProducerDetails}:studio-page:v${CACHE_VERSIONS.producerStudioPage}:${malId}`,
    ttl: CacheTtl.Long,
  }
)

/** Cache of one magazine page. */
export const producerMagazinePageCache = defineCache<
  MagazinePage,
  [malId: number]
>({
  key: (malId) =>
    `${CacheKeyPrefix.ProducerDetails}:magazine-page:v${CACHE_VERSIONS.producerMagazinePage}:${malId}`,
  ttl: CacheTtl.Long,
})

/** Cache keys of the producer payloads. */
export const producerCacheKeys = {
  list: producerListCache.key,
  details: producerDetailsCache.key,
  studioPage: producerStudioPageCache.key,
  magazinePage: producerMagazinePageCache.key,
}
