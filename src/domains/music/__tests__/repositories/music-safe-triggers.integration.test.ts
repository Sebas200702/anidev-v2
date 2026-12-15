/**
 * Integration: triggers keep `music.is_safe` / `popularity` right.
 *
 * @module domains/music/__tests__/repositories/music-safe-triggers.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Raw SQL (as the external scraper writes) inside a
 * transaction that is rolled back, so no data survives.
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
} from '../../../anime/__tests__/fixtures/ensure-adult-genres'

const enabled = !!process.env.RUN_DB_TESTS

const ADULT = 900_000_001
const SAFE = 900_000_002
const MUSIC = 900_000_004

describe.skipIf(!enabled)(
  'music safe triggers (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let c: PoolClient
    let hentai: number
    let genres: AdultGenres

    const music = async () =>
      (
        await c.query<{ is_safe: boolean; popularity: number | null }>(
          'SELECT is_safe, popularity FROM music WHERE id=$1',
          [MUSIC]
        )
      ).rows[0]
    const link = (animeId: number) =>
      c.query('INSERT INTO anime_music (anime_id, music_id) VALUES ($1, $2)', [
        animeId,
        MUSIC,
      ])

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
        `INSERT INTO anime (mal_id, title, rating, members) VALUES
           ($1, 'adult', 'Rx - Hentai', 1000), ($2, 'safe', 'PG-13', 500)`,
        [ADULT, SAFE]
      )
      await c.query(`INSERT INTO music (id, type) VALUES ($1, 'OP')`, [MUSIC])
    })

    afterEach(async () => {
      await c.query('ROLLBACK')
      c.release()
    })

    afterAll(async () => {
      await genres?.cleanup()
      await pool.end()
    })

    it('keeps a theme with no anime safe and without popularity', async () => {
      expect(await music()).toEqual({ is_safe: true, popularity: null })
    })

    it('updates on new links, member changes and flag flips', async () => {
      await link(ADULT)
      expect(await music()).toEqual({ is_safe: false, popularity: 1000 })
      await link(SAFE)
      expect(await music()).toEqual({ is_safe: true, popularity: 1000 })
      await c.query('UPDATE anime SET members = 2000 WHERE mal_id=$1', [SAFE])
      expect(await music()).toEqual({ is_safe: true, popularity: 2000 })
      await c.query('DELETE FROM anime_music WHERE anime_id=$1', [SAFE])
      expect(await music()).toEqual({ is_safe: false, popularity: 1000 })
      await c.query(`UPDATE anime SET rating = 'G' WHERE mal_id=$1`, [ADULT])
      expect(await music()).toEqual({ is_safe: true, popularity: 1000 })
    })

    it('hides a theme when a genre link turns its only anime adult', async () => {
      await link(SAFE)
      expect((await music()).is_safe).toBe(true)
      await c.query('INSERT INTO anime_genre VALUES ($1, $2)', [SAFE, hentai])
      expect((await music()).is_safe).toBe(false)
    })

    it('follows an anime_music link repointed to another theme', async () => {
      await link(ADULT)
      await c.query(`INSERT INTO music (id, type) VALUES ($1, 'ED')`, [
        MUSIC + 1,
      ])
      await c.query(
        'UPDATE anime_music SET music_id = $1 WHERE music_id = $2',
        [MUSIC + 1, MUSIC]
      )
      expect(await music()).toEqual({ is_safe: true, popularity: null })
    })
  }
)
