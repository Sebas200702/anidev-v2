/**
 * Integration tests for the person (staff) search filters and browse mode
 * against a real Postgres.
 *
 * @module domains/people/__tests__/repositories/person-search-filters.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); seeds and removes its own probe rows.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const VOICE = 999_012_001
const STAFF = 999_012_002
const CHARACTER = 999_012_011
const ANIME = 999_012_021
/** Above every real `favorites`, so the probes lead a browse page. */
const TOP_FAVORITES = 2_000_000_000

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('person search filters (integration)', () => {
  let pool: PgPool
  let repo: typeof import('@people/repositories/person-search')['personSearchRepository']
  const ids = async (query: Parameters<typeof repo.search>[0]) =>
    (await repo.search(query)).map((row) => row.malId)

  beforeAll(async () => {
    await import('dotenv/config')
    repo = (await import('@people/repositories/person-search'))
      .personSearchRepository
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    const q = (text: string, values: unknown[]) => pool.query(text, values)
    await q(
      `INSERT INTO staff (mal_id, name, birthday, favorites) VALUES
       ($1,'Zqvel Voice','1993-04-02',$3),($2,'Zqvel Staff','1978',$3)
       ON CONFLICT (mal_id) DO UPDATE SET birthday = EXCLUDED.birthday,
         favorites = EXCLUDED.favorites`,
      [VOICE, STAFF, TOP_FAVORITES]
    )
    await q(
      `INSERT INTO anime (mal_id, title, type, rating)
       VALUES ($1,'Zqvel Show','TV','PG-13 - Teens 13 or older')
       ON CONFLICT (mal_id) DO NOTHING`,
      [ANIME]
    )
    await q(
      `INSERT INTO character (mal_id, name) VALUES ($1,'Zqvel Hero')
       ON CONFLICT DO NOTHING`,
      [CHARACTER]
    )
    await q(
      `INSERT INTO character_voice_actor (character_id, staff_id, language)
       VALUES ($1,$2,'English') ON CONFLICT DO NOTHING`,
      [CHARACTER, VOICE]
    )
    await q(
      `INSERT INTO anime_staff (anime_id, staff_id, role) VALUES
       ($1,$2,'Director'),($1,$2,'Storyboard') ON CONFLICT DO NOTHING`,
      [ANIME, STAFF]
    )
  })

  afterAll(async () => {
    await pool.query('DELETE FROM anime WHERE mal_id = $1', [ANIME])
    await pool.query('DELETE FROM character WHERE mal_id = $1', [CHARACTER])
    await pool.query('DELETE FROM staff WHERE mal_id = ANY($1)', [
      [VOICE, STAFF],
    ])
    await pool.end()
  })

  it('splits voice actors from staff in a text search', async () => {
    const page = { query: 'zqvel', page: 1, limit: 10 }
    expect(await ids({ ...page, kind: 'voice-actor' })).toEqual([VOICE])
    expect(await ids({ ...page, kind: 'staff' })).toEqual([STAFF])
    expect(await repo.count({ query: 'zqvel', kind: 'staff' })).toBe(1)
  })

  it('filters by dub language and birth decade', async () => {
    const page = { query: 'zqvel', page: 1, limit: 10 }
    expect(await ids({ ...page, language: ['English'] })).toEqual([VOICE])
    expect(await ids({ ...page, decade: 1970 })).toEqual([STAFF])
    expect(await ids({ ...page, decade: 2000 })).toEqual([])
  })

  it('browses with the same filters (aggregated metrics)', async () => {
    expect(await ids({ page: 1, limit: 2 })).toEqual(
      expect.arrayContaining([VOICE, STAFF])
    )
    expect(
      await ids({ page: 1, limit: 1, kind: 'voice-actor', decade: 1990 })
    ).toEqual([VOICE])
    expect(await ids({ page: 1, limit: 1, kind: 'staff' })).toEqual([STAFF])
    expect(await repo.count({ kind: 'staff', decade: 1970 })).toBeGreaterThan(0)
  })
})
