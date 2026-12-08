/**
 * Test helper for the `withStaleCache` wiring of a service.
 *
 * @module shared/__tests__/helpers/stale-cache
 * @remarks
 * Service tests replace `withStaleCache` with a spy that still runs `compute`.
 * That alone never proves the service wired the cache correctly, so this helper
 * checks the options it received: the fresh/stale keys and that every callback
 * reads and writes the right key with the right TTL.
 */
import { expect, type Mock } from 'vitest'

/** Options object a service hands to `withStaleCache`. */
export interface StaleCacheCall {
  key: string
  staleKey: string
  getCache: () => Promise<unknown>
  getStaleCache: (key: string) => Promise<unknown>
  setCache: (key: string, value: unknown) => Promise<unknown>
  setStaleCache: (key: string, value: unknown) => Promise<unknown>
  compute: () => Promise<unknown>
}

/** What the service is expected to have configured. */
export interface StaleCacheExpectation {
  key: string
  ttlSeconds: number
  staleTtlSeconds: number
}

/**
 * Asserts the keys and read/write callbacks of one `withStaleCache` call.
 *
 * @param withStaleCache - The spy standing in for `withStaleCache`
 * @param store - The `cacheGet` / `cacheSet` spies behind the callbacks
 * @param expected - Key and TTLs the service should use
 * @param callIndex - Which recorded call to inspect (default: the first)
 */
export const expectStaleCacheWiring = async (
  withStaleCache: Mock,
  store: { cacheGet: Mock; cacheSet: Mock },
  expected: StaleCacheExpectation,
  callIndex = 0
): Promise<void> => {
  const opts = withStaleCache.mock.calls[callIndex]?.[0] as StaleCacheCall
  expect(opts).toBeDefined()
  expect(opts.key).toBe(expected.key)
  expect(opts.staleKey).toBe(`${expected.key}:stale`)

  store.cacheGet.mockClear()
  store.cacheSet.mockClear()

  await opts.getCache()
  expect(store.cacheGet).toHaveBeenLastCalledWith(expected.key)

  await opts.getStaleCache(opts.staleKey)
  expect(store.cacheGet).toHaveBeenLastCalledWith(opts.staleKey)

  const fresh = { payload: 'fresh' }
  await opts.setCache(opts.key, fresh)
  expect(store.cacheSet).toHaveBeenLastCalledWith(expected.key, fresh, {
    ttlSeconds: expected.ttlSeconds,
  })

  const stale = { payload: 'stale' }
  await opts.setStaleCache(opts.staleKey, stale)
  expect(store.cacheSet).toHaveBeenLastCalledWith(opts.staleKey, stale, {
    ttlSeconds: expected.staleTtlSeconds,
  })
}
