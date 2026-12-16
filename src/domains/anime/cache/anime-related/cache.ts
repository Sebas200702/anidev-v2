/**
 * Cache helpers for the related-work cards of an anime.
 *
 * @module domains/anime/cache/anime-related/cache
 * @remarks
 * Read-through cache for the {@link AnimeCard}s that
 * {@link animeRelatedService.getRelatedCardsFor} returns.
 *
 * **Key format:** `anime:related:{malId}`
 *
 * **TTL:** `CacheTtl.Medium` (3600 s), the same as `anime:full`, whose
 * relations decide the ids: both entries expire together, so a relation added
 * to the aggregate shows up its cards within the hour.
 *
 * **User independence:** the parental floor is a fixed SQL filter in the
 * repository, so the cards never depend on the viewer and one entry serves
 * everybody. An empty list is cached too (a title without visible relations).
 *
 * @see {@link animeRelatedService}
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeCard } from '@anime/types'

/**
 * Read-through cache for related cards keyed by the viewed anime's MAL ID.
 */
export const animeRelatedCache = {
  /**
   * Builds the cache key for a title's related cards.
   *
   * @param malId - MyAnimeList identifier of the viewed anime
   * @returns `anime:related:{malId}`
   */
  key(malId: number) {
    return `${CacheKeyPrefix.AnimeRelated}:${malId}`
  },

  /**
   * Retrieves cached related cards.
   *
   * @param malId - Viewed anime MAL ID
   * @returns The cards on hit (possibly `[]`), `null` on miss
   */
  async get(malId: number): Promise<AnimeCard[] | null> {
    return cacheGet<AnimeCard[]>(this.key(malId))
  },

  /**
   * Stores related cards.
   *
   * @param malId - Viewed anime MAL ID
   * @param value - Cards in display order
   */
  async set(malId: number, value: AnimeCard[]): Promise<void> {
    await cacheSet<AnimeCard[]>(this.key(malId), value, {
      ttlSeconds: CacheTtl.Medium,
    })
  },
}
