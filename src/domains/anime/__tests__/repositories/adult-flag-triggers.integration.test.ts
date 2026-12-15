/**
 * Integration: triggers keep `anime.is_adult` / `manga.is_adult` right.
 *
 * @module domains/anime/__tests__/repositories/adult-flag-triggers.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Every case runs raw SQL (as the external scraper
 * does) inside a transaction that is rolled back, so no data survives.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
} from 'vitest'
import type { Pool as PgPool, PoolClient } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const ADULT = 900_000_001
const SAFE = 900_000_002
const MANGA = 900_000_003

const idOf = (rows: { mal_id: number; name: string }[], name: string) => {
  const row = rows.find((r) => r.name === name)
  if (!row) throw new Error(`genre ${name} missing: seed the database`)
  return row.mal_id
}

describe.skipIf(!enabled)(
  'adult flag triggers (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let c: PoolClient
    let hentai: number
    let erotica: number

    const val = async <T>(text: string, params: unknown[] = []) =>
      (await c.query(text, params)).rows[0] as T
    const adult = async (id: number) =>
      (
        await val<{ v: boolean }>(
          'SELECT is_adult v FROM anime WHERE mal_id=$1',
          [id]
        )
      ).v

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })
      const g = await pool.query<{ mal_id: number; name: string }>(
        `SELECT mal_id, name FROM genre WHERE name IN ('Hentai', 'Erotica')`
      )
      hentai = idOf(g.rows, 'Hentai')
      erotica = idOf(g.rows, 'Erotica')
    })

    beforeEach(async () => {
      c = await pool.connect()
      await c.query('BEGIN')
      await c.query(
        `INSERT INTO anime (mal_id, title, rating, members) VALUES
           ($1, 'adult', 'Rx - Hentai', 1000), ($2, 'safe', 'PG-13', 500)`,
        [ADULT, SAFE]
      )
      await c.query(`INSERT INTO manga (mal_id, title) VALUES ($1, 'm')`, [
        MANGA,
      ])
    })

    afterEach(async () => {
      await c.query('ROLLBACK')
      c.release()
    })

    afterAll(async () => {
      await pool.end()
    })

    it('flags a new anime by its rating and an unflagged one by genre', async () => {
      expect(await adult(ADULT)).toBe(true)
      expect(await adult(SAFE)).toBe(false)
    })

    it('flips on a genre link insert and back on delete', async () => {
      await c.query('INSERT INTO anime_genre VALUES ($1, $2)', [SAFE, hentai])
      expect(await adult(SAFE)).toBe(true)
      await c.query('DELETE FROM anime_genre WHERE anime_id=$1', [SAFE])
      expect(await adult(SAFE)).toBe(false)
    })

    it('counts Erotica only while the rating is NULL', async () => {
      await c.query('INSERT INTO anime_genre VALUES ($1, $2)', [SAFE, erotica])
      expect(await adult(SAFE)).toBe(false)
      await c.query('UPDATE anime SET rating = NULL WHERE mal_id=$1', [SAFE])
      expect(await adult(SAFE)).toBe(true)
      await c.query(`UPDATE anime SET rating = 'G' WHERE mal_id=$1`, [SAFE])
      expect(await adult(SAFE)).toBe(false)
      await c.query(`UPDATE anime SET rating = 'Rx - Hentai' WHERE mal_id=$1`, [
        SAFE,
      ])
      expect(await adult(SAFE)).toBe(true)
    })

    it('follows a repointed genre link (UPDATE)', async () => {
      await c.query('INSERT INTO anime_genre VALUES ($1, $2)', [SAFE, hentai])
      await c.query(`UPDATE anime_genre SET genre_id = 1 WHERE anime_id=$1`, [
        SAFE,
      ])
      expect(await adult(SAFE)).toBe(false)
    })

    it('flips manga on an adult genre link insert and delete', async () => {
      const flag = async () =>
        (
          await val<{ v: boolean }>(
            'SELECT is_adult v FROM manga WHERE mal_id=$1',
            [MANGA]
          )
        ).v
      expect(await flag()).toBe(false)
      await c.query('INSERT INTO manga_genre VALUES ($1, $2)', [MANGA, erotica])
      expect(await flag()).toBe(true)
      await c.query('DELETE FROM manga_genre WHERE manga_id=$1', [MANGA])
      expect(await flag()).toBe(false)
    })
  }
)
