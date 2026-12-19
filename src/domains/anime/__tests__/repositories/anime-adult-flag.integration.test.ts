/**
 * Integration: the stored `anime.is_adult` flag equals the legacy floor.
 *
 * @module domains/anime/__tests__/repositories/anime-adult-flag.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Compares the helper-built query with the legacy
 * per-row `NOT EXISTS` SQL over the whole table, a filtered list and a count.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { SQL } from 'drizzle-orm'
import type { Pool as PgPool } from 'pg'
import { legacySafeAnime } from '@anime/__tests__/fixtures/legacy-adult-sql'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)(
  'anime adult flag (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let newIds: (extra: SQL, order: SQL, limit: number) => Promise<number[]>

    const legacyIds = async (extra: string, order: string, limit: number) => {
      const { rows } = await pool.query<{ id: number }>(
        `SELECT a.mal_id AS id FROM anime a
         WHERE ${legacySafeAnime('a')} ${extra}
         ORDER BY ${order} LIMIT ${limit}`
      )
      return rows.map((r) => r.id)
    }

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })
      const { db } = await import('@db/client')
      const { anime } = await import('@db/schemas/anime')
      const { safeAnimeFloor } = await import(
        '@anime/repositories/parental-floor'
      )
      const { and } = await import('drizzle-orm')
      newIds = async (extra, order, limit) => {
        const rows = await db
          .select({ id: anime.malId })
          .from(anime)
          .where(and(safeAnimeFloor(anime.malId, anime.rating), extra))
          .orderBy(order)
          .limit(limit)
        return rows.map((r) => r.id)
      }
    })

    afterAll(async () => {
      await pool.end()
    })

    it('lists the same anime, in the same order, as the legacy floor', async () => {
      const { sql } = await import('drizzle-orm')
      expect(await newIds(sql`true`, sql`mal_id`, 1_000_000)).toEqual(
        await legacyIds('', 'a.mal_id', 1_000_000)
      )
    })

    it('keeps order and rows of a filtered, popularity-sorted page', async () => {
      const { sql } = await import('drizzle-orm')
      const page = await newIds(
        sql`type = 'TV' AND year >= 2000`,
        sql`members DESC NULLS LAST, mal_id`,
        300
      )
      expect(page).toEqual(
        await legacyIds(
          `AND a.type = 'TV' AND a.year >= 2000`,
          'a.members DESC NULLS LAST, a.mal_id',
          300
        )
      )
    })

    it('counts the same number of safe anime', async () => {
      const { rows } = await pool.query<{ legacy: string; stored: string }>(
        `SELECT
           count(*) FILTER (WHERE ${legacySafeAnime('a')}) AS legacy,
           count(*) FILTER (WHERE NOT a.is_adult) AS stored
         FROM anime a`
      )
      expect(rows[0].stored).toBe(rows[0].legacy)
      expect(Number(rows[0].stored)).toBeGreaterThan(0)
    })
  }
)
