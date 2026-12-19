/**
 * Test helper: registers the silent `@config/env` and queued `@db/client` mocks of repository tests.
 *
 * @module test-utils/db-queue-env
 * @remarks
 * Load it with `await vi.hoisted(() => import('@/test-utils/db-queue-env'))` before importing the repository, then
 * import `h` (a {@link createDbQueueHarness} harness) from it and queue results with `h.results`. Not a test file
 * (no `.test` suffix).
 */
import { vi } from 'vitest'
import { createDbQueueHarness } from './db-queue-harness'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

/** The queued `db` harness behind the mocked `@db/client`. */
export const h = createDbQueueHarness()

vi.mock('@db/client', () => ({ db: h.db }))
