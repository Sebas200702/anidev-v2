/**
 * Cache wrapper of the description link resolution.
 *
 * @module domains/people/services/description-links/cache
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'

/** Read-through cache with a stale copy for database outages. */
export const withDescriptionLinksCache = <T>(
  key: string,
  ttlSeconds: number,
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
