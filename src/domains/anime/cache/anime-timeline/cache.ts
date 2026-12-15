/**
 * Cache helpers for the order-independent timeline payload.
 *
 * @module domains/anime/cache/anime-timeline/cache
 * @remarks
 * Read-through cache for {@link AnimeTimelineData} from
 * {@link animeTimelineService.getTimeline}.
 *
 * **Key format:** `anime:timeline:v1:{malId}`
 *
 * **TTL:** `CacheTtl.Long` (86400 s) — franchise relations change rarely and
 * the load costs a recursive chain query plus branch and edge queries.
 *
 * **Null vs miss:** `null` from `get` triggers recompute; an empty `chain` may
 * be cached for a title with no timeline.
 *
 * @see {@link animeTimelineService}
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeTimelineData } from './types'

/**
 * Read-through cache for timeline data keyed by MAL ID.
 */
export const animeTimelineCache = {
  /**
   * Builds the cache key for a title's timeline data.
   *
   * @param malId - MyAnimeList identifier of the viewed anime
   * @returns `anime:timeline:v1:{malId}`
   */
  key(malId: number) {
    return `${CacheKeyPrefix.AnimeTimeline}:${malId}`
  },

  /**
   * Retrieves cached timeline data.
   *
   * @param malId - Viewed anime MAL ID
   * @returns The data on hit, `null` on miss
   */
  async get(malId: number): Promise<AnimeTimelineData | null> {
    return cacheGet<AnimeTimelineData>(this.key(malId))
  },

  /**
   * Stores timeline data.
   *
   * @param malId - Viewed anime MAL ID
   * @param value - Chain, branch rows and story edges (chain may be empty)
   */
  async set(malId: number, value: AnimeTimelineData): Promise<void> {
    await cacheSet<AnimeTimelineData>(this.key(malId), value, {
      ttlSeconds: CacheTtl.Long,
    })
  },
}
