/**
 * Test helper: shared pieces of the people search filter integration tests.
 *
 * @module domains/people/__tests__/helpers/search-integration-kit
 */
import type { Pool as PgPool } from 'pg'

/** Above every real `favorites`, so the probes lead a browse page. */
export const TOP_FAVORITES = 2_000_000_000

/** Connects a pool from the environment the integration suites opt into. */
export const connectPool = async (): Promise<PgPool> => {
  await import('dotenv/config')
  const { Pool } = await import('pg')
  return new Pool({ connectionString: process.env.DATABASE_URL })
}

/** Binds a repository `search` to a helper that resolves just the `malId`s. */
export const malIdsOf =
  <Q>(search: (query: Q) => Promise<{ malId: number }[]>) =>
  async (query: Q) =>
    (await search(query)).map((row) => row.malId)
