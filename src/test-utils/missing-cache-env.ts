/**
 * Test helper: registers the silent `@config/env` and always-missing `@lib/cache/cache-primitives` mocks that
 * service tests share.
 *
 * @module test-utils/missing-cache-env
 * @remarks
 * Load it with `await vi.hoisted(() => import('@/test-utils/missing-cache-env'))` so the mocks exist before the
 * service under test is imported. Not a test file (no `.test` suffix).
 */
import { vi } from 'vitest'
import { missingCachePrimitives } from './cache-store-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/cache-primitives', () => missingCachePrimitives())
