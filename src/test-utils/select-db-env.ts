/**
 * Test helper: registers the silent `@config/env` and select-only `@db/client` mocks of repository tests.
 *
 * @module test-utils/select-db-env
 * @remarks
 * Load it with `await vi.hoisted(() => import('@/test-utils/select-db-env'))` before importing the repository, then
 * import `select` from it to steer query results. Not a test file (no `.test` suffix).
 */
import { vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

/** The `db.select` spy behind the mocked `@db/client`. */
export const select = vi.fn()

vi.mock('@db/client', () => ({ db: { select } }))
