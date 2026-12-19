/**
 * Test helper: registers the `@config/env` and `@lib/cache/cache-primitives` mocks cache tests share.
 *
 * @module test-utils/cache-spies-env
 * @remarks
 * Load it with `await vi.hoisted(() => import('@/test-utils/cache-spies-env'))` so the mocks exist before the cache
 * under test is imported, then import the spies from it. Not a test file (no `.test` suffix).
 */
import { vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    REDIS_URL: 'redis://localhost:6379',
  },
}))

/** Spies behind the mocked `@lib/cache/cache-primitives`. */
export const cacheGet = vi.fn()
export const cacheSet = vi.fn()
export const cacheDel = vi.fn()

vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet, cacheDel }))
