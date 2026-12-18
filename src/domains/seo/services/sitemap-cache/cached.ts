/**
 * Stale-while-error cache of the sitemap documents and their page layouts.
 *
 * @module domains/seo/services/sitemap-cache/cached
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'

/**
 * Serves `compute` through the cache: fresh for a day, then the stale copy
 * when the computation fails.
 *
 * @param key - Cache key; never built from user input
 */
export const cachedValue = <T>(
  key: string,
  compute: () => Promise<T>
): Promise<StaleResult<T>> =>
  withStaleCache<T>({
    key,
    staleKey: `${key}:stale`,
    getCache: () => cacheGet<T>(key),
    getStaleCache: (staleKey) => cacheGet<T>(staleKey),
    setCache: (_, value) => cacheSet(key, value, { ttlSeconds: CacheTtl.Long }),
    setStaleCache: (staleKey, value) =>
      cacheSet(staleKey, value, { ttlSeconds: CacheTtl.Stale }),
    compute,
  })
