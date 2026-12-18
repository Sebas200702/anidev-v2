/**
 * Redis cache for the home feature candidate pools.
 *
 * @module domains/anime/cache/anime-feature/cache
 */
import { carouselThemeSegment } from '@anime/cache/anime-carousel'
import type { AnimeFeatureKind } from '@anime/constants'
import type { AnimeFeaturePool, CarouselCriteria } from '@anime/types'
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/**
 * Read/write access to the candidate pool of each feature block and theme.
 *
 * @remarks
 * **Key:** `anime:carousel:feature:v3:{kind}:g{genre}:y{from}-{to}` — beside the
 * carousel pools, so clearing `anime:carousel:*` resets both. The pool is
 * cached; the pick is drawn per request.
 *
 * **TTL:** {@link CacheTtl.Long} (86400 s)
 *
 * @see {@link animeFeatureService}
 */
export const animeFeatureCache = {
  /** Returns the cache key of a block's theme. */
  key(kind: AnimeFeatureKind, criteria: CarouselCriteria) {
    return `${CacheKeyPrefix.AnimeCarousel}:feature:v${CACHE_VERSIONS.animeFeature}:${kind}:${carouselThemeSegment(criteria)}`
  },

  /** Reads a cached pool, or `null` on a miss. */
  async get(
    kind: AnimeFeatureKind,
    criteria: CarouselCriteria
  ): Promise<AnimeFeaturePool | null> {
    return cacheGet<AnimeFeaturePool>(this.key(kind, criteria))
  },

  /** Stores a pool for {@link CacheTtl.Long}. */
  async set(
    kind: AnimeFeatureKind,
    criteria: CarouselCriteria,
    value: AnimeFeaturePool
  ): Promise<void> {
    return cacheSet<AnimeFeaturePool>(this.key(kind, criteria), value, {
      ttlSeconds: CacheTtl.Long,
    })
  },
}
