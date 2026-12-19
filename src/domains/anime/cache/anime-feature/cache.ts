/**
 * Redis cache for the home feature candidate pools.
 *
 * @module domains/anime/cache/anime-feature/cache
 */
import { carouselThemeSegment } from '@anime/cache/anime-carousel'
import type { AnimeFeatureKind } from '@anime/constants'
import type { AnimeFeaturePool, CarouselCriteria } from '@anime/types'
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/**
 * Candidate pool of each feature block and theme, Long TTL. The pool is cached; the pick is
 * drawn per request.
 *
 * @remarks
 * Key `anime:carousel:feature:v{N}:{kind}:{theme}` sits beside the carousel pools, so clearing
 * `anime:carousel:*` resets both.
 */
export const animeFeatureCache = defineCache<
  AnimeFeaturePool,
  [kind: AnimeFeatureKind, criteria: CarouselCriteria]
>({
  key: (kind, criteria) =>
    `${CacheKeyPrefix.AnimeCarousel}:feature:v${CACHE_VERSIONS.animeFeature}:${kind}:${carouselThemeSegment(criteria)}`,
  ttl: CacheTtl.Long,
})
