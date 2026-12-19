/**
 * Integration: TRUNCATE and a backfill re-run leave the derived columns right.
 *
 * @module domains/anime/__tests__/repositories/adult-flag-truncate.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Every case runs inside a transaction that is rolled
 * back (TRUNCATE is transactional in PostgreSQL), so no data is lost.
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
import {
  ensureAdultGenres,
  type AdultGenres,
} from '@anime/__tests__/fixtures/ensure-adult-genres'

const enabled = !!process.env.RUN_DB_TESTS

const ANIME = 900_001_011
const MUSIC = 900_001_012
const MANGA = 900_001_013

describe.skipIf(!enabled)(
  'adult flag truncate and backfill (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let c: PoolClient
    let hentai: number
    let genres: AdultGenres

    const n = async (sql: string) =>
      Number((await c.query<{ n: string }>(sql)).rows[0].n)

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })
      genres = await ensureAdultGenres(pool, ['Hentai'])
      hentai = genres.ids.Hentai
    })

    beforeEach(async () => {
      c = await pool.connect()
      await c.query('BEGIN')
      await c.query(
        `INSERT INTO anime (mal_id, title, rating, members) VALUES ($1, 'a', 'PG-13', 7)`,
        [ANIME]
      )
      await c.query(`INSERT INTO music (id, type) VALUES ($1, 'OP')`, [MUSIC])
      await c.query(`INSERT INTO manga (mal_id, title) VALUES ($1, 'm')`, [
        MANGA,
      ])
      await c.query('INSERT INTO anime_music VALUES ($1, $2)', [ANIME, MUSIC])
      await c.query('INSERT INTO anime_genre VALUES ($1, $2)', [ANIME, hentai])
      await c.query('INSERT INTO manga_genre VALUES ($1, $2)', [MANGA, hentai])
    })

    afterEach(async () => {
      await c.query('ROLLBACK')
      c.release()
    })

    afterAll(async () => {
      await genres?.cleanup()
      await pool.end()
    })

    it('repairs every flag after TRUNCATE anime_genre', async () => {
      await c.query('TRUNCATE anime_genre')
      expect(
        await n(
          `SELECT count(*) n FROM anime WHERE is_adult AND rating IS DISTINCT FROM 'Rx - Hentai'`
        )
      ).toBe(0)
      expect(await n(`SELECT count(*) n FROM music WHERE NOT is_safe`)).toBe(
        await n(
          `SELECT count(*) n FROM music mu WHERE NOT music_safe_value(mu.id)`
        )
      )
    })

    it('repairs every flag after TRUNCATE manga_genre', async () => {
      await c.query('TRUNCATE manga_genre')
      expect(await n('SELECT count(*) n FROM manga WHERE is_adult')).toBe(0)
    })

    it('repairs music after TRUNCATE anime CASCADE', async () => {
      await c.query('TRUNCATE anime CASCADE')
      expect(
        await n(
          'SELECT count(*) n FROM music WHERE NOT is_safe OR popularity IS NOT NULL'
        )
      ).toBe(0)
    })

    it('repairs music after TRUNCATE anime_music', async () => {
      await c.query('TRUNCATE anime_music')
      expect(
        await n('SELECT count(*) n FROM music WHERE popularity IS NOT NULL')
      ).toBe(0)
    })

    it('a backfill re-run (step B) changes no row', async () => {
      const anime = await c.query(
        'UPDATE anime SET is_adult = true WHERE NOT is_adult AND anime_adult_value(mal_id, rating)'
      )
      const manga = await c.query(
        'UPDATE manga SET is_adult = true WHERE NOT is_adult AND manga_adult_value(mal_id)'
      )
      expect([anime.rowCount, manga.rowCount]).toEqual([0, 0])
      expect(
        await n(`SELECT count(*) n FROM music WHERE is_safe IS DISTINCT FROM music_safe_value(id)
          OR popularity IS DISTINCT FROM music_popularity_value(id)`)
      ).toBe(0)
      expect(
        await n(
          `SELECT count(*) n FROM anime WHERE is_adult IS DISTINCT FROM anime_adult_value(mal_id, rating)`
        )
      ).toBe(0)
      expect(
        await n(
          `SELECT count(*) n FROM manga WHERE is_adult IS DISTINCT FROM manga_adult_value(mal_id)`
        )
      ).toBe(0)
    })
  }
)
