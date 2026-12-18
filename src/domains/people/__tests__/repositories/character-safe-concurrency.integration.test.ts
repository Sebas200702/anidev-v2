/**
 * Integration: concurrent writers cannot leave `character.is_safe` stale.
 *
 * @module domains/people/__tests__/repositories/character-safe-concurrency.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Two real connections with explicit BEGIN/COMMIT
 * ordering (as `adult-flag-concurrency.integration`). The rows are committed,
 * so they use a reserved id range and are deleted in `afterEach`.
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
import { readFileSync } from 'node:fs'
import type { Pool as PgPool, PoolClient } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const CH = 999_037_101
const ANIME_SAFE = 999_037_111
const ANIME_ADULT = 999_037_112
const SETTLE_MS = 300

const settle = () => new Promise((r) => setTimeout(r, SETTLE_MS))

describe.skipIf(!enabled)(
  'character.is_safe concurrency (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let a: PoolClient
    let b: PoolClient

    const safe = async () =>
      (await pool.query('SELECT is_safe FROM character WHERE mal_id=$1', [CH]))
        .rows[0].is_safe as boolean

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 })
    })

    beforeEach(async () => {
      await pool.query(
        `INSERT INTO character (mal_id, name) VALUES ($1,'Qrace')`,
        [CH]
      )
      await pool.query(
        `INSERT INTO anime (mal_id, title, type, rating) VALUES
         ($1,'Qrace Safe','TV','PG-13 - Teens 13 or older'),
         ($2,'Qrace Adult','TV','Rx - Hentai')`,
        [ANIME_SAFE, ANIME_ADULT]
      )
      a = await pool.connect()
      b = await pool.connect()
    })

    afterEach(async () => {
      for (const c of [a, b]) {
        await c.query('ROLLBACK')
        c.release()
      }
      await pool.query('DELETE FROM anime WHERE mal_id = ANY($1)', [
        [ANIME_SAFE, ANIME_ADULT],
      ])
      await pool.query('DELETE FROM character WHERE mal_id = $1', [CH])
    })

    afterAll(() => pool.end())

    it('a link racing an anime turning adult still hides the character', async () => {
      await a.query('BEGIN')
      await b.query('BEGIN')
      await a.query(`INSERT INTO anime_character VALUES ($1, $2, 'Main')`, [
        ANIME_SAFE,
        CH,
      ])
      const flip = b.query(
        `UPDATE anime SET rating = 'Rx - Hentai' WHERE mal_id = $1`,
        [ANIME_SAFE]
      )
      await settle()
      await a.query('COMMIT')
      await flip
      await b.query('COMMIT')
      expect(await safe()).toBe(false)
    })

    it('dropping the safe link racing an adult link ends hidden', async () => {
      await pool.query(`INSERT INTO anime_character VALUES ($1, $2, 'Main')`, [
        ANIME_SAFE,
        CH,
      ])
      await a.query('BEGIN')
      await b.query('BEGIN')
      await a.query('DELETE FROM anime_character WHERE character_id = $1', [CH])
      const link = b.query(
        `INSERT INTO anime_character VALUES ($1, $2, 'Main')`,
        [ANIME_ADULT, CH]
      )
      await settle()
      await a.query('COMMIT')
      await link
      await b.query('COMMIT')
      expect(await safe()).toBe(false)
    })

    it('a prod backfill batch racing a safe link keeps the character safe', async () => {
      const file = readFileSync('odd/tasks/seo-improvements-prod.sql', 'utf8')
      const template = /'(SELECT character_refresh_safe[^']+)'/.exec(file)?.[1]
      expect(template).toBeDefined()
      const batch = (template ?? '').replaceAll('%s', String(CH))

      // Pre-backfill state: only an adult appearance, flag still the default.
      await pool.query(`INSERT INTO anime_character VALUES ($1, $2, 'Main')`, [
        ANIME_ADULT,
        CH,
      ])
      await pool.query(
        'UPDATE character SET is_safe = true WHERE mal_id = $1',
        [CH]
      )
      await a.query('BEGIN')
      await a.query(`INSERT INTO anime_character VALUES ($1, $2, 'Main')`, [
        ANIME_SAFE,
        CH,
      ])
      const run = b.query(batch)
      await settle()
      await a.query('COMMIT')
      await run
      expect(await safe()).toBe(true)
    })
  }
)
