/**
 * Integration: the stored `manga.is_adult` flag equals the legacy filter.
 *
 * @module domains/manga/__tests__/repositories/manga-adult-flag.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Runs the real list and count repository methods and
 * the legacy per-row `NOT EXISTS` SQL, and compares rows, order and totals.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'
import { legacySafeManga } from '@anime/__tests__/fixtures/legacy-adult-sql'

const enabled = !!process.env.RUN_DB_TESTS

const COMBOS = [
  { label: 'unfiltered', where: 'true', filters: {} },
  {
    label: 'type + year range',
    where: `m.type = 'manga' AND m.year >= 2000 AND m.year <= 2015`,
    filters: { type: ['manga'], yearFrom: 2000, yearTo: 2015 },
  },
  {
    label: 'score floor',
    where: 'm.score IS NOT NULL AND m.score >= 7',
    filters: { scoreMin: 7 },
  },
] as const

describe.skipIf(!enabled)(
  'manga adult flag (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let repo: typeof import('@manga/repositories/manga-list')['mangaListRepository']

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })
      ;({ mangaListRepository: repo } = await import(
        '@manga/repositories/manga-list'
      ))
    })

    afterAll(async () => {
      await pool.end()
    })

    it.each(COMBOS)('lists the same works in order: $label', async (c) => {
      const page = await repo.getMangaList({
        page: 1,
        limit: 200,
        parentalVariant: 'safe',
        sort: 'popularity',
        ...c.filters,
      } as never)
      const { rows } = await pool.query<{ id: number }>(
        `SELECT m.mal_id AS id FROM manga m
         WHERE ${legacySafeManga('m')} AND ${c.where}
         ORDER BY m.members DESC NULLS LAST, m.mal_id LIMIT 200`
      )
      if (c.label === 'unfiltered') expect(page.length).toBeGreaterThan(0)
      expect(page.map((r) => r.malId)).toEqual(rows.map((r) => r.id))
    })

    it.each(COMBOS)('counts the same total: $label', async (c) => {
      const total = await repo.countMangaList({
        page: 1,
        limit: 1,
        parentalVariant: 'safe',
        ...c.filters,
      } as never)
      const { rows } = await pool.query<{ n: string }>(
        `SELECT count(*) AS n FROM manga m
         WHERE ${legacySafeManga('m')} AND ${c.where}`
      )
      expect(total).toBe(Number(rows[0].n))
    })

    it('flags exactly the works the legacy filter hides', async () => {
      const { rows } = await pool.query<{ diff: string }>(
        `SELECT count(*) AS diff FROM manga m
         WHERE m.is_adult = ${legacySafeManga('m')}`
      )
      expect(rows[0].diff).toBe('0')
    })
  }
)
