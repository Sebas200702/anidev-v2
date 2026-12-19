/**
 * Test helper: offline SQL probe for repositories that run raw Drizzle SQL through a mocked
 * `db.execute`.
 *
 * @module test-utils/sql-probe
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import { beforeEach, vi, type Mock } from 'vitest'

/**
 * Resets the mocked `execute` before each test (empty result set) and returns a reader for the
 * SQL text and params of its latest call.
 *
 * @param execute - The mocked `db.execute`.
 * @returns `lastSql()` rendering the most recent statement with `PgDialect`.
 */
export const createSqlProbe = (execute: Mock) => {
  beforeEach(() => {
    vi.clearAllMocks()
    execute.mockResolvedValue({ rows: [] })
  })

  return () => new PgDialect().sqlToQuery(execute.mock.calls.at(-1)?.[0])
}
