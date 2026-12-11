/**
 * Redis cache for the featured-anime carousel.
 *
 * @module domains/anime/cache/anime-carousel/cache
 */
import type { CarouselCriteria, CarouselPool } from '@anime/types'
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'

/** Serialises a theme into a stable key segment (`g22:y2013-2019`). */
export const carouselThemeSegment = ({ genreId, years }: CarouselCriteria) =>
  `g${genreId ?? 'any'}:y${years?.from ?? 'any'}-${years?.to ?? 'now'}`

/**
 * Read/write access to the candidate pool of each carousel theme.
 *
 * @remarks
 * **Key:** `anime:carousel:pool:g{genre}:y{from}-{to}` — one entry per theme
 * (genre × year window), global (no per-user variants). The pool is cached,
 * (tagged with the criteria that built it after any relaxing), not the
 * slides: the service samples it on every request, so reloads vary
 * while the database is hit at most once per theme and TTL.
 *
 * **TTL:** {@link CacheTtl.Medium} (3600 s)
 *
 * @see {@link animeCarouselService}
 */
export const animeCarouselCache = {
  /** Returns the cache key of a theme. */
  key(criteria: CarouselCriteria) {
    return `${CacheKeyPrefix.AnimeCarousel}:pool:${carouselThemeSegment(criteria)}`
  },

  /** Reads a theme's cached pool, or `null` on a miss. */
  async get(criteria: CarouselCriteria): Promise<CarouselPool | null> {
    return cacheGet<CarouselPool>(this.key(criteria))
  },

  /** Stores a theme's pool for {@link CacheTtl.Medium}. */
  async set(criteria: CarouselCriteria, value: CarouselPool): Promise<void> {
    return cacheSet<CarouselPool>(this.key(criteria), value, {
      ttlSeconds: CacheTtl.Medium,
    })
  },
}
