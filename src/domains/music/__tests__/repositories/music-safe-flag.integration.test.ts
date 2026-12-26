/**
 * Integration: stored `music.is_safe` / `popularity` equal the legacy SQL.
 *
 * @module domains/music/__tests__/repositories/music-safe-flag.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Compares the helper-built list/count with the
 * legacy per-row subplans: same rows, same order, same totals. Lists keep
 * only playable songs, so a few themes get a version (reserved `version_id`
 * range, removed in `afterAll`) and the legacy SQL applies the same floor.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { SQL } from 'drizzle-orm'
import type { Pool as PgPool } from 'pg'
import {
  legacyMusicPopularity,
  legacySafeMusic,
} from '@anime/__tests__/fixtures/legacy-adult-sql'

const enabled = !!process.env.RUN_DB_TESTS
/** `version_id` range of the versions this spec adds. */
const VERSION_BASE = 999_013_000
const PLAYABLE = `EXISTS (SELECT 1 FROM music_version v WHERE v.music_id = mu.id)`

const COMBOS = [
  { label: 'unfiltered', where: 'true', filters: {} },
  { label: 'ED only', where: `mu.type = 'ED'`, filters: { type: 'ED' } },
  {
    label: 'OP in an era',
    where: `mu.type = 'OP' AND EXISTS (SELECT 1 FROM anime_music am
      JOIN anime a ON a.mal_id = am.anime_id
      WHERE am.music_id = mu.id AND a.year BETWEEN 2005 AND 2020)`,
    filters: { type: 'OP', yearFrom: 2005, yearTo: 2020 },
  },
] as const

describe.skipIf(!enabled)(
  'music safe flag (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let listIds: (filters: object, limit: number) => Promise<number[]>
    let countOf: (filters: object) => Promise<number>

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })
      await pool.query(
        `INSERT INTO music_version (music_id, version, version_id)
         SELECT mu.id, 1, $1 + row_number() OVER (ORDER BY mu.id)
         FROM music mu
         WHERE NOT EXISTS (SELECT 1 FROM music_version v WHERE v.music_id = mu.id)
         ORDER BY mu.id LIMIT 20`,
        [VERSION_BASE]
      )
      const { db } = await import('@db/client')
      const { music } = await import('@db/schemas/music')
      const { buildMusicListFilters, buildMusicListSort } = await import(
        '@music/repositories/music-list'
      )
      const { and, count } = await import('drizzle-orm')
      const where = (f: object): SQL | undefined =>
        and(...buildMusicListFilters(f as never))
      listIds = async (f, limit) =>
        (
          await db
            .select({ id: music.id })
            .from(music)
            .where(where(f))
            .orderBy(...buildMusicListSort({ sort: 'popularity' }))
            .limit(limit)
        ).map((r) => r.id)
      countOf = async (f) =>
        (await db.select({ n: count() }).from(music).where(where(f)))[0].n
    })

    afterAll(async () => {
      await pool.query(
        'DELETE FROM music_version WHERE version_id > $1 AND version_id <= $2',
        [VERSION_BASE, VERSION_BASE + 20]
      )
      await pool.end()
    })

    it.each(COMBOS)('lists the same themes in order: $label', async (c) => {
      const { rows } = await pool.query<{ id: number }>(
        `SELECT mu.id FROM music mu
         WHERE ${legacySafeMusic('mu')} AND ${PLAYABLE} AND ${c.where}
         ORDER BY ${legacyMusicPopularity('mu')} DESC NULLS LAST, mu.id
         LIMIT 300`
      )
      const ids = await listIds(c.filters, 300)
      if (c.label === 'unfiltered') expect(ids.length).toBeGreaterThan(0)
      expect(ids).toEqual(rows.map((r) => r.id))
    })

    it.each(COMBOS)('counts the same total: $label', async (c) => {
      const { rows } = await pool.query<{ n: string }>(
        `SELECT count(*) AS n FROM music mu
         WHERE ${legacySafeMusic('mu')} AND ${PLAYABLE} AND ${c.where}`
      )
      expect(await countOf(c.filters)).toBe(Number(rows[0].n))
    })

    it('stores the legacy flag and popularity on every theme', async () => {
      const { rows } = await pool.query<{ bad: string }>(
        `SELECT count(*) AS bad FROM music mu
         WHERE mu.is_safe IS DISTINCT FROM ${legacySafeMusic('mu')}
            OR mu.popularity IS DISTINCT FROM ${legacyMusicPopularity('mu')}`
      )
      expect(rows[0].bad).toBe('0')
    })
  }
)
