/**
 * Test helper: registers the SQL-capable `@config/env` and `select`/`execute` `@db/client` mocks of repository tests.
 *
 * @module test-utils/select-execute-db-env
 * @remarks
 * Load it with `await vi.hoisted(() => import('@/test-utils/select-execute-db-env'))` before importing the
 * repository, then import `select` and `execute` from it. Not a test file (no `.test` suffix).
 */
import { vi } from 'vitest'
import { sqlEnvMock } from './silent-env-mock'

/** The `db.select` and `db.execute` spies behind the mocked `@db/client`. */
export const select = vi.fn()
export const execute = vi.fn()

vi.mock('@config/env', () => sqlEnvMock())
vi.mock('@db/client', () => ({ db: { select, execute } }))
