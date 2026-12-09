/**
 * Integration test for the list import upsert against a real Postgres.
 *
 * @module domains/user/__tests__/repositories/list-import.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); expects `db:seed:e2e` (anime with mal id `SEED_ANIME_MAL_ID`). Manages a throwaway user (cascade-cleans its list).
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Pool as PoolType } from 'pg'
import { SEED_ANIME_MAL_ID } from '../../../../../e2e/fixtures/seed-data'

const enabled = !!process.env.RUN_DB_TESTS
const TEST_USER = 'test-list-import-user'
const ANIME_ID = SEED_ANIME_MAL_ID

const row = (overrides: Record<string, unknown> = {}) => ({
  animeId: ANIME_ID,
  status: 'completed' as const,
  score: 9,
  episodesWatched: 26,
  updatedAt: new Date('2026-06-01T00:00:00Z'),
  ...overrides,
})

describe.skipIf(!enabled)('list import repository (integration)', () => {
  let repo: typeof import('@user/repositories/list-import')['importListRepository']
  let pool: PoolType

  const stored = async () =>
    (
      await pool.query(
        'select status, score, episodes_watched, is_favorite, updated_at from user_anime_list where user_id = $1 and anime_id = $2',
        [TEST_USER, ANIME_ID]
      )
    ).rows[0]

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `insert into "user" (id, name, email, email_verified, created_at, updated_at)
       values ($1, 'Test', 'list-import-test@example.com', false, now(), now())
       on conflict (id) do nothing`,
      [TEST_USER]
    )
    repo = (await import('@user/repositories/list-import')).importListRepository
  })

  afterAll(async () => {
    await pool.query('delete from "user" where id = $1', [TEST_USER])
    await pool.end()
  })

  beforeEach(async () => {
    await pool.query('delete from user_anime_list where user_id = $1', [
      TEST_USER,
    ])
    await repo.importListEntries(TEST_USER, [row()])
    await pool.query(
      'update user_anime_list set is_favorite = true where user_id = $1',
      [TEST_USER]
    )
  })

  it('creates the row with the remote updated_at and the date added left to the default', async () => {
    expect(await stored()).toMatchObject({
      status: 'completed',
      score: 9,
      episodes_watched: 26,
      updated_at: new Date('2026-06-01T00:00:00Z'),
    })
    const { rows } = await pool.query(
      'select added_at from user_anime_list where user_id = $1',
      [TEST_USER]
    )
    expect(rows[0].added_at.getTime()).toBeGreaterThan(
      new Date('2026-06-02T00:00:00Z').getTime()
    )
  })

  it('skips an identical re-import, leaving the stored row unchanged', async () => {
    const before = await stored()

    expect(await repo.importListEntries(TEST_USER, [row()])).toEqual({
      created: 0,
      updated: 0,
    })
    expect(await stored()).toEqual(before)
    expect(before).toMatchObject({
      status: 'completed',
      score: 9,
      episodes_watched: 26,
      is_favorite: true,
      updated_at: new Date('2026-06-01T00:00:00Z'),
    })
  })

  it('overwrites with a newer remote entry and keeps is_favorite', async () => {
    const newer = row({
      status: 'dropped',
      score: 3,
      episodesWatched: 5,
      updatedAt: new Date('2026-07-01T00:00:00Z'),
    })
    expect(await repo.importListEntries(TEST_USER, [newer])).toEqual({
      created: 0,
      updated: 1,
    })
    expect(await stored()).toMatchObject({
      status: 'dropped',
      score: 3,
      episodes_watched: 5,
      is_favorite: true,
      updated_at: new Date('2026-07-01T00:00:00Z'),
    })
  })

  it('skips an older remote entry, leaving the stored row unchanged', async () => {
    const before = await stored()
    const older = row({
      status: 'dropped',
      updatedAt: new Date('2026-05-01T00:00:00Z'),
    })

    expect(await repo.importListEntries(TEST_USER, [older])).toEqual({
      created: 0,
      updated: 0,
    })
    expect(await stored()).toEqual(before)
  })
})
