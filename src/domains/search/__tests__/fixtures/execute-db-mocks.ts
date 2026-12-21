/**
 * Test fixture: raw-SQL `db.execute` stub and the module mocks the search repositories share.
 *
 * @module domains/search/__tests__/fixtures/execute-db-mocks
 */
import { vi } from 'vitest'

export const createExecuteHarness = () => ({ execute: vi.fn() })

/** `@config/env` stub with a database URL so the SQL dialect can render. */
export const sqlTestEnvMock = () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
})

/** `@music/repositories/safe-music` stub with a recognizable SQL floor. */
export const safeMusicFloorMock = async () => {
  const { sql } = await import('drizzle-orm')
  return { safeMusicFilter: () => sql`safe_music_floor` }
}
