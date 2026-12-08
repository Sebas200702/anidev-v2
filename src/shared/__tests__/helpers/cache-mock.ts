/**
 * Test helper: pass-through fakes for the `@lib/cache` module.
 *
 * @module shared/__tests__/helpers/cache-mock
 * @remarks
 * Service tests exercise the compute pipeline in isolation, so `withStaleCache` / `withCache` are
 * replaced by fakes that run `compute` (and, in the lifecycle variants, touch every cache hook so
 * tests can assert on them). `vi.mock` factories are hoisted, so load this module lazily:
 *
 * ```ts
 * vi.mock('@lib/cache', () =>
 *   import('@shared/__tests__/helpers/cache-mock').then((m) => m.staleCacheModule())
 * )
 * ```
 *
 * Not a test file (no `.test` suffix).
 */
import { type Mock, vi } from 'vitest'

/** Options shape the fake `withStaleCache` reads (subset of the real one). */
export interface StaleCacheOptions {
  key: string
  staleKey: string
  getCache: () => Promise<unknown>
  getStaleCache: (key: string) => Promise<unknown>
  setCache: (key: string, value: unknown) => Promise<unknown>
  setStaleCache: (key: string, value: unknown) => Promise<unknown>
  compute: () => Promise<unknown>
}

/** Options shape the fake `withCache` reads (subset of the real one). */
export interface CacheOptions {
  key: string
  getCache: () => Promise<unknown>
  setCache: (key: string, value: unknown) => Promise<unknown>
  compute: () => Promise<unknown>
}

/** Runs every stale-cache hook around `compute`, always returning a fresh value. */
export const runStaleCacheLifecycle = async (opts: StaleCacheOptions) => {
  await opts.getCache()
  await opts.getStaleCache(opts.staleKey)
  const value = await opts.compute()
  await opts.setCache(opts.key, value)
  await opts.setStaleCache(opts.staleKey, value)
  return { value, isStale: false }
}

/** Runs only `compute` — for services whose cache hooks are not under test. */
export const runStaleCacheCompute = async (opts: {
  compute: () => Promise<unknown>
}) => ({ value: await opts.compute(), isStale: false })

/** Runs `getCache` → `compute` → `setCache`, always returning the computed value. */
export const runCacheLifecycle = async (opts: CacheOptions) => {
  await opts.getCache()
  const value = await opts.compute()
  await opts.setCache(opts.key, value)
  return value
}

/**
 * Builds a `@lib/cache` module fake around a `withStaleCache` implementation.
 *
 * @param withStaleCache - Defaults to {@link runStaleCacheLifecycle}
 */
export const staleCacheModule = (
  withStaleCache: (
    opts: StaleCacheOptions
  ) => Promise<unknown> = runStaleCacheLifecycle
) => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withStaleCache: vi.fn(withStaleCache),
})

/** Builds a `@lib/cache` module fake whose `withStaleCache` only runs `compute`. */
export const computeOnlyStaleCacheModule = () =>
  staleCacheModule(runStaleCacheCompute)

/** Builds a `@lib/cache` module fake around {@link runCacheLifecycle}. */
export const cacheModule = () => ({ withCache: runCacheLifecycle })

/** The spies of a `@lib/cache` module mocked with {@link staleCacheModule}. */
export interface StaleCacheModuleMock {
  cacheGet: Mock
  cacheSet: Mock
  withStaleCache: Mock
}

/**
 * Views the mocked `@lib/cache` namespace as its spies.
 *
 * @example
 * ```ts
 * import * as cacheModule from '@lib/cache'
 * const cache = asStaleCacheMock(cacheModule)
 * expect(cache.withStaleCache).toHaveBeenCalled()
 * ```
 */
export const asStaleCacheMock = (cacheModule: unknown) =>
  cacheModule as StaleCacheModuleMock
