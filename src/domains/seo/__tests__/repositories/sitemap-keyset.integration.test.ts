/**
 * Integration: id-range paging of the entity sitemap segments.
 *
 * @module domains/seo/__tests__/repositories/sitemap-keyset.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); the paging checks are read-only, the late-insert case creates and removes its own `character` rows. With a small page size the pages must
 * partition the eligible rows exactly: no gap, no duplicate, in id order, and
 * the layout must agree with a plain count.
 */
import { beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

const FAMILIES = ['manga', 'character', 'music'] as const
const PAGE = 500

describe.skipIf(!enabled)(
  'sitemap keyset paging (integration)',
  { timeout: 60_000 },
  () => {
    let repo: (typeof import('@seo/repositories/sitemap-entities'))['sitemapEntitiesRepository']
    let paging: typeof import('@seo/services/sitemap-segments/paging')

    beforeAll(async () => {
      await import('dotenv/config')
      repo = (await import('@seo/repositories/sitemap-entities'))
        .sitemapEntitiesRepository
      paging = await import('@seo/services/sitemap-segments/paging')
    })

    describe.each(FAMILIES)('%s', (name) => {
      it('partitions the eligible rows into exact, ordered pages', async () => {
        const source = repo[name]
        const everything: number[] = []
        for (let after: number | null = null; ;) {
          const rows: { id: number }[] = await source.after(after, 5_000)
          everything.push(...rows.map((row) => row.id))
          if (rows.length < 5_000) break
          after = rows[rows.length - 1].id
        }
        expect(everything).toEqual([...everything].sort((a, b) => a - b))
        expect(new Set(everything).size).toBe(everything.length)

        const layout = await source.layout(PAGE)
        const pages = paging.pageCountOf(layout)
        expect(pages).toBe(Math.max(1, Math.ceil(everything.length / PAGE)))

        const seen: number[] = []
        for (let page = 1; page <= pages; page++) {
          const after = paging.afterIdOf(layout, page)
          expect(after).not.toBeUndefined()
          const rows = await source.after(
            after ?? null,
            50_000,
            paging.untilIdOf(layout, page)
          )
          if (page < pages) expect(rows).toHaveLength(PAGE)
          seen.push(...rows.map((row) => row.id))
        }
        expect(seen).toEqual(everything)
      })
    })

    it('keeps a row inserted since the layout was cached inside its page', async () => {
      const { Pool } = await import('pg')
      const pool = new Pool({ connectionString: process.env.DATABASE_URL })
      const source = repo.character
      // Own fixture: sparse high ids (every other id free) so a gap exists on
      // any database, however small its seed is.
      const base = 2_000_000_000
      const fixture = Array.from({ length: 12 }, (_, i) => base + i * 2)
      const all = [...fixture]
      try {
        await pool.query(
          `INSERT INTO character (mal_id, name, favorites)
           SELECT unnest($1::int[]), 'Qkeyset', 50`,
          [fixture]
        )
        const layout = await source.layout(3)
        const first = layout.boundaries.find((b) => fixture.includes(b))
        expect(first).toBeDefined()
        const page = layout.boundaries.indexOf(first as number) + 1
        const id = (first as number) - 1
        all.push(id)
        await pool.query(
          `INSERT INTO character (mal_id, name, favorites)
           VALUES ($1, 'Qkeyset', 50)`,
          [id]
        )
        const read = async (n: number) =>
          (
            await source.after(
              paging.afterIdOf(layout, n) ?? null,
              50_000,
              paging.untilIdOf(layout, n)
            )
          ).map((row) => row.id)
        const one = await read(page)
        const two = await read(page + 1)
        const ids = [...one, ...two]
        expect(new Set(ids).size).toBe(ids.length)
        expect(one).toContain(id)
        expect(one).toContain(first)
        expect(two).not.toContain(first)
        expect(Math.max(...one)).toBe(first)
        const lower = paging.afterIdOf(layout, page) ?? 0
        const upper = paging.untilIdOf(layout, page + 1) ?? 2_147_483_647
        const expected = await pool.query<{ id: number }>(
          `SELECT mal_id AS id FROM character
           WHERE is_safe AND favorites >= 50 AND mal_id > $1 AND mal_id <= $2 ORDER BY mal_id`,
          [lower, upper]
        )
        expect(ids).toEqual(expected.rows.map((row) => row.id))
      } finally {
        await pool.query(
          'DELETE FROM character WHERE mal_id = ANY($1::int[])',
          [all]
        )
        await pool.end()
      }
    })
  }
)
