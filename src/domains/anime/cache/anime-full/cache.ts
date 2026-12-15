/**
 * Cache helpers for full anime detail payloads.
 *
 * @module domains/anime/cache/anime-full/cache
 * @remarks
 * Read-through cache for {@link AnimeFullDetails} from
 * {@link animeFullService.getAnimeFullByMalId}. Aggregates more tables than
 * {@link animeDetailsCache} (relations, music, external IDs, synonyms).
 *
 * **Key format:** `anime:full:{malId}`
 *
 * **TTL:** `CacheTtl.Medium` (3600 s) — balances freshness of scores/rankings
 * with cost of multi-repo `Promise.all` in the full service.
 *
 * @see {@link animeFullService}
 * @see {@link mapAnimeToFullDetails}
 */
import type { AnimeFullDetails } from '@anime/types'
import { cacheDel, cacheGet, cacheSet } from '@lib/cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/**
 * Read-through cache for {@link AnimeFullDetails} keyed by MAL ID.
 */
export const animeFullCache = {
  /**
   * Builds the Redis cache key for a full anime detail entry.
   *
   * @param malId - MyAnimeList identifier
   * @returns `anime:full:v6:{malId}`
   *
   * @remarks
   * `v2` added the coverage fields (aired, duration, source, rank, producer
   * `malId`); `v3` the theme artists, store links, audio and cover URLs; `v4` the YouTube
   * trailer; `v5` the trailer YouTube id (`trailerYoutubeId`) next to it; `v6` the
   * canonical slug urls of the relations.
   * Bumping it keeps payloads of an older shape from being served.
   */
  key(malId: number) {
    return `${CacheKeyPrefix.AnimeFull}:v${CACHE_VERSIONS.animeFull}:${malId}`
  },

  /**
   * Retrieves cached full anime details.
   *
   * @param malId - MyAnimeList identifier
   * @returns {@link AnimeFullDetails} on hit, `null` on miss
   */
  async get(malId: number): Promise<AnimeFullDetails | null> {
    return cacheGet<AnimeFullDetails>(this.key(malId))
  },

  /**
   * Stores full anime details in Redis.
   *
   * @param malId - MyAnimeList identifier
   * @param value - Serialized full payload from {@link mapAnimeToFullDetails}
   */
  async set(malId: number, value: AnimeFullDetails): Promise<void> {
    return cacheSet(this.key(malId), value, {
      ttlSeconds: CacheTtl.Medium,
    })
  },

  /**
   * Builds the degraded-provenance marker key for a full entry.
   *
   * @param malId - MyAnimeList identifier
   * @returns `anime:full:{malId}:degraded`
   */
  degradedKey(malId: number) {
    return `${this.key(malId)}:degraded`
  },

  /**
   * Marks a cached payload as assembled from degraded sub-reads.
   *
   * @param malId - MyAnimeList identifier
   */
  async markDegraded(malId: number): Promise<void> {
    return cacheSet(this.degradedKey(malId), '1', {
      ttlSeconds: CacheTtl.Medium,
    })
  },

  /**
   * Clears the degraded marker after a fresh recompute.
   *
   * @param malId - MyAnimeList identifier
   */
  async clearDegraded(malId: number): Promise<void> {
    return cacheDel(this.degradedKey(malId))
  },

  /**
   * Whether the cached payload was assembled from degraded sub-reads.
   *
   * @param malId - MyAnimeList identifier
   * @returns `true` when the marker exists; fail-open `false`
   */
  async isDegraded(malId: number): Promise<boolean> {
    return (await cacheGet<string>(this.degradedKey(malId))) !== null
  },
}
