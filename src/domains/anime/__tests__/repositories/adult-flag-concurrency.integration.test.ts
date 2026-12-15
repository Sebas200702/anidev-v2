/**
 * Integration: concurrent writers cannot leave a derived flag stale.
 *
 * @module domains/anime/__tests__/repositories/adult-flag-concurrency.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Two real connections with explicit
 * BEGIN/COMMIT ordering. The rows are committed, so they use a reserved id
 * range and are deleted in `afterEach`.
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest'
import type { Pool as PgPool, PoolClient } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const ANIME = 900_001_001
const MUSIC = 900_001_002
const MANGA = 900_001_003
const SETTLE_MS = 300

const settle = () => new Promise((r) => setTimeout(r, SETTLE_MS))

describe.skipIf(!enabled)(
  'adult flag concurrency (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let a: PoolClient
    let b: PoolClient
    let hentai: number
    let erotica: number

    const one = async <T>(sql: string, params: unknown[] = []) =>
      (await pool.query(sql, params)).rows[0] as T

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 })
      const g = await pool.query<{ mal_id: number; name: string }>(
        `SELECT mal_id, name FROM genre WHERE name IN ('Hentai', 'Erotica')`
      )
      const id = (n: string) => {
        const row = g.rows.find((r) => r.name === n)
        if (!row) throw new Error(`genre ${n} missing: seed the database`)
        return row.mal_id
      }
      hentai = id('Hentai')
      erotica = id('Erotica')
    })

    beforeEach(async () => {
      await pool.query(
        `INSERT INTO anime (mal_id, title, rating) VALUES ($1, 'race', 'PG-13')`,
        [ANIME]
      )
      await pool.query(`INSERT INTO music (id, type) VALUES ($1, 'OP')`, [
        MUSIC,
      ])
      await pool.query(
        `INSERT INTO manga (mal_id, title) VALUES ($1, 'race')`,
        [MANGA]
      )
      a = await pool.connect()
      b = await pool.connect()
    })

    afterEach(async () => {
      for (const c of [a, b]) {
        await c.query('ROLLBACK')
        c.release()
      }
      await pool.query('DELETE FROM anime WHERE mal_id = $1', [ANIME])
      await pool.query('DELETE FROM music WHERE id = $1', [MUSIC])
      await pool.query('DELETE FROM manga WHERE mal_id = $1', [MANGA])
    })

    afterAll(async () => {
      await pool.end()
    })

    it('a link racing a genre insert still ends with a hidden theme', async () => {
      await a.query('BEGIN')
      await b.query('BEGIN')
      await a.query(
        'INSERT INTO anime_music (anime_id, music_id) VALUES ($1, $2)',
        [ANIME, MUSIC]
      )
      const genre = b.query('INSERT INTO anime_genre VALUES ($1, $2)', [
        ANIME,
        hentai,
      ])
      await settle()
      await a.query('COMMIT')
      await genre
      await b.query('COMMIT')

      const row = await one<{ is_safe: boolean }>(
        'SELECT is_safe FROM music WHERE id = $1',
        [MUSIC]
      )
      expect(row.is_safe).toBe(false)
    })

    it('two sessions deleting the two adult genres leave the manga safe', async () => {
      await pool.query('INSERT INTO manga_genre VALUES ($1, $2), ($1, $3)', [
        MANGA,
        hentai,
        erotica,
      ])
      await a.query('BEGIN')
      await b.query('BEGIN')
      await a.query(
        'DELETE FROM manga_genre WHERE manga_id=$1 AND genre_id=$2',
        [MANGA, hentai]
      )
      const del = b.query(
        'DELETE FROM manga_genre WHERE manga_id=$1 AND genre_id=$2',
        [MANGA, erotica]
      )
      await settle()
      await a.query('COMMIT')
      await del
      await b.query('COMMIT')

      const row = await one<{ is_adult: boolean }>(
        'SELECT is_adult FROM manga WHERE mal_id = $1',
        [MANGA]
      )
      expect(row.is_adult).toBe(false)
    })
  }
)
