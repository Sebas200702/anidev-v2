/**
 * Stale-while-error cache of the artist page reads.
 *
 * @module domains/music/cache/artist-detail/cache
 * @remarks
 * **Key format:** `music:artist-detail:<view>:<stable args>`. Fresh for the
 * given TTL; on an infra failure the last good copy (`:stale`) is served.
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { stableStringify } from '@lib/cache/stable-stringify'

/**
 * Builds an artist cache key.
 *
 * @example
 * ```ts
 * artistDetailCacheKey('detail', 4214) // 'music:artist-detail:detail:4214'
 * ```
 */
export const artistDetailCacheKey = (view: string, args: unknown): string =>
  `${CacheKeyPrefix.MusicArtistDetail}:${view}:${stableStringify(args)}`

/**
 * Serves a payload from cache with a stale fallback.
 *
 * @param key - Fresh key (stale copy under `${key}:stale`)
 * @param ttlSeconds - Fresh TTL
 * @param compute - Builds the payload on a miss
 */
export const withArtistDetailCache = <T>(
  key: string,
  ttlSeconds: CacheTtl,
  compute: () => Promise<T>
): Promise<StaleResult<T>> =>
  withStaleCache({
    key,
    staleKey: `${key}:stale`,
    getCache: () => cacheGet<T>(key),
    getStaleCache: (staleKey) => cacheGet<T>(staleKey),
    setCache: (_, value) => cacheSet(key, value, { ttlSeconds }),
    setStaleCache: (staleKey, value) =>
      cacheSet(staleKey, value, { ttlSeconds: CacheTtl.Stale }),
    compute,
  })
