/**
 * Redis cache for the featured-anime carousel.
 *
 * @module domains/anime/cache/anime-carousel/cache
 */
import type { CarouselCriteria, CarouselPool } from '@anime/types'
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/** Serialises a theme into a stable key segment (`g22:y2013-2019`). */
export const carouselThemeSegment = ({ genreId, years }: CarouselCriteria) =>
  `g${genreId ?? 'any'}:y${years?.from ?? 'any'}-${years?.to ?? 'now'}`

/** Candidate pool per drawn theme, key `anime:carousel:pool:v{N}:{theme}`; Long TTL. */
export const animeCarouselCache = defineCache<
  CarouselPool,
  [criteria: CarouselCriteria]
>({
  key: (criteria) =>
    `${CacheKeyPrefix.AnimeCarousel}:pool:v${CACHE_VERSIONS.animeCarousel}:${carouselThemeSegment(criteria)}`,
  ttl: CacheTtl.Long,
})
