/**
 * Integration tests for the character search filters and browse mode
 * against a real Postgres.
 *
 * @module domains/people/__tests__/repositories/character-search-filters.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); seeds and removes its own probe rows.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const ID = { main: 999_011_101, support: 999_011_102, adult: 999_011_103 }
const SAFE_ANIME = 999_011_111
const ADULT_ANIME = 999_011_112
const VOICE = 999_011_121
/** Above every real `favorites`, so the probes lead a browse page. */
const TOP_FAVORITES = 2_000_000_000

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('character search filters (integration)', () => {
  let pool: PgPool
  let repo: typeof import('@people/repositories/character-search')['characterSearchRepository']
  const ids = async (query: Parameters<typeof repo.search>[0]) =>
    (await repo.search(query)).map((row) => row.malId)

  beforeAll(async () => {
    await import('dotenv/config')
    repo = (await import('@people/repositories/character-search'))
      .characterSearchRepository
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    const q = (text: string, values: unknown[]) => pool.query(text, values)
    await q(
      `INSERT INTO character (mal_id, name, favorites) VALUES
       ($1,'Qvornel Main',$4),($2,'Qvornel Support',$4),($3,'Qvornel Adult',$4)
       ON CONFLICT (mal_id) DO UPDATE SET favorites = EXCLUDED.favorites`,
      [ID.main, ID.support, ID.adult, TOP_FAVORITES]
    )
    await q(
      `INSERT INTO anime (mal_id, title, type, rating) VALUES
       ($1,'Qvornel Safe','TV','PG-13 - Teens 13 or older'),
       ($2,'Qvornel Adult Show','TV','Rx - Hentai')
       ON CONFLICT (mal_id) DO NOTHING`,
      [SAFE_ANIME, ADULT_ANIME]
    )
    await q(
      `INSERT INTO anime_character (anime_id, character_id, role) VALUES
       ($1,$3,'Main'),($1,$4,'Supporting'),($2,$5,'Main')
       ON CONFLICT DO NOTHING`,
      [SAFE_ANIME, ADULT_ANIME, ID.main, ID.support, ID.adult]
    )
    await q(
      `INSERT INTO staff (mal_id, name) VALUES ($1,'Qvornel Voice')
       ON CONFLICT DO NOTHING`,
      [VOICE]
    )
    await q(
      `INSERT INTO character_voice_actor (character_id, staff_id, language)
       VALUES ($1,$3,'English'),($2,$3,'Japanese') ON CONFLICT DO NOTHING`,
      [ID.main, ID.support, VOICE]
    )
  })

  afterAll(async () => {
    await pool.query('DELETE FROM anime WHERE mal_id = ANY($1)', [
      [SAFE_ANIME, ADULT_ANIME],
    ])
    await pool.query('DELETE FROM character WHERE mal_id = ANY($1)', [
      Object.values(ID),
    ])
    await pool.query('DELETE FROM staff WHERE mal_id = $1', [VOICE])
    await pool.end()
  })

  it('filters a text search by role in a non-adult anime', async () => {
    const page = { query: 'qvornel', page: 1, limit: 10 }
    expect(await ids({ ...page, role: ['Main'] })).toEqual([ID.main])
    expect(await ids({ ...page, role: ['Supporting'] })).toEqual([ID.support])
    expect(await repo.count({ query: 'qvornel', role: ['Main'] })).toBe(1)
  })

  it('filters a text search by dub language', async () => {
    const page = { query: 'qvornel', page: 1, limit: 10 }
    expect(await ids({ ...page, language: ['English'] })).toEqual([ID.main])
    expect(await ids({ ...page, language: ['French'] })).toEqual([])
    expect(await repo.count({ query: 'qvornel', language: ['Japanese'] })).toBe(
      1
    )
  })

  it('browses most favorited first, filtered and adult-floored', async () => {
    const top = await ids({ page: 1, limit: 3 })
    expect(top).toEqual(expect.arrayContaining([ID.main, ID.support]))
    expect(top).not.toContain(ID.adult)
    expect(
      await ids({ page: 1, limit: 1, role: ['Main'], language: ['English'] })
    ).toEqual([ID.main])
    expect(await repo.count({ role: ['Main'] })).toBeGreaterThan(0)
  })
})
