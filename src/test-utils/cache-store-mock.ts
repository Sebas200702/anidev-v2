/**
 * Test helper: fakes for the cache modules a service reads through.
 *
 * @module test-utils/cache-store-mock
 * @remarks
 * `withStaleCache` is replaced by a fake that runs `compute` (and, in the lifecycle variant, every
 * cache hook so tests can assert on them); `@lib/cache/cache-primitives` supplies `cacheGet` /
 * `cacheSet` spies. `vi.mock` factories are hoisted, so build the fakes with `vi.hoisted`:
 *
 * ```ts
 * const cache = await vi.hoisted(() =>
 *   import('@/test-utils/cache-store-mock').then((m) => m.computeOnlyCacheStore())
 * )
 * vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
 * vi.mock('@lib/cache/cache-store', () => cache.store)
 * ```
 *
 * Not a test file (no `.test` suffix).
 */
import { vi } from 'vitest'

/** Options shape the fake `withStaleCache` reads (subset of the real one). */
export interface StaleCacheCall {
  key: string
  staleKey: string
  getCache: () => Promise<unknown>
  setCache: (key: string, value: unknown) => Promise<unknown>
  setStaleCache: (key: string, value: unknown) => Promise<unknown>
  compute: () => Promise<unknown>
}

type StaleCacheImpl = (
  opts: StaleCacheCall
) => Promise<{ value: unknown; isStale: boolean }>

const computeOnly: StaleCacheImpl = async (opts) => ({
  value: await opts.compute(),
  isStale: false,
})

const lifecycle: StaleCacheImpl = async (opts) => {
  await opts.getCache()
  const value = await opts.compute()
  await opts.setCache(opts.key, value)
  await opts.setStaleCache(opts.staleKey, value)
  return { value, isStale: false }
}

const buildCacheStore = (withStaleCacheImpl: StaleCacheImpl) => {
  const cacheGet = vi.fn()
  const cacheSet = vi.fn()
  const withStaleCache = vi.fn(withStaleCacheImpl)
  return {
    cacheGet,
    cacheSet,
    withStaleCache,
    /** Module fake for `@lib/cache/cache-primitives`. */
    primitives: { cacheGet, cacheSet },
    /** Module fake for `@lib/cache/cache-store`. */
    store: { withStaleCache },
  }
}

/** Fakes whose `withStaleCache` only runs `compute`. */
export const computeOnlyCacheStore = () => buildCacheStore(computeOnly)

/** Fakes whose `withStaleCache` also touches `getCache`, `setCache` and `setStaleCache`. */
export const lifecycleCacheStore = () => buildCacheStore(lifecycle)

/** Module fake for `@lib/cache/cache-primitives` where every read misses and every write succeeds. */
export const missingCachePrimitives = () => ({
  cacheGet: vi.fn(() => Promise.resolve(null)),
  cacheSet: vi.fn(() => Promise.resolve(undefined)),
  cacheDel: vi.fn(() => Promise.resolve(undefined)),
})
