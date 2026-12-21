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
import { cacheDel, cacheGet, cacheSet } from '@lib/cache/cache-primitives'
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'

const fullDetailsCache = defineCache<AnimeFullDetails>({
  prefix: CacheKeyPrefix.AnimeFull,
  version: 'animeFull',
  ttl: CacheTtl.Medium,
})

const degradedKey = (malId: number) => `${fullDetailsCache.key(malId)}:degraded`

/**
 * Cache of {@link AnimeFullDetails} plus a `:degraded` marker for payloads assembled while the
 * music source was stale, so cache hits keep reporting `isStale` until a fresh recompute.
 */
export const animeFullCache = {
  ...fullDetailsCache,
  degradedKey,

  /** Flags the cached payload as built from degraded sources. */
  markDegraded: (malId: number): Promise<void> =>
    cacheSet(degradedKey(malId), '1', { ttlSeconds: CacheTtl.Medium }),

  /** Clears the degraded flag after a clean recompute. */
  clearDegraded: (malId: number): Promise<void> => cacheDel(degradedKey(malId)),

  /** Whether the cached payload was built from degraded sources. */
  isDegraded: async (malId: number): Promise<boolean> =>
    (await cacheGet<string>(degradedKey(malId))) !== null,
}
