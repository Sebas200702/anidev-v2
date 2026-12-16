/**
 * Integration: id-range paging of the entity sitemap segments.
 *
 * @module domains/seo/__tests__/repositories/sitemap-keyset.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); read-only. With a small page size the pages must
 * partition the eligible rows exactly: no gap, no duplicate, in id order, and
 * the layout must agree with a plain count.
 */
import { beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

const FAMILIES = ['manga', 'character', 'staff', 'music'] as const
const PAGE = 500

describe.skipIf(!enabled)(
  'sitemap keyset paging (integration)',
  { timeout: 60_000 },
  () => {
    let repo: typeof import('@seo/repositories/sitemap-entities')['sitemapEntitiesRepository']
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
        for (let after: number | null = null; ; ) {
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
      const layout = await source.layout(PAGE)
      const [first] = layout.boundaries as [number]
      expect(first).toBeDefined()
      const gap = await pool.query<{ id: number }>(
        `SELECT g AS id FROM generate_series(
           (SELECT min(mal_id) FROM character WHERE is_safe) + 1, $1::int - 1) g
         WHERE NOT EXISTS (SELECT 1 FROM character WHERE mal_id = g) LIMIT 1`,
        [first]
      )
      const id = gap.rows[0]?.id as number
      expect(id).toBeDefined()
      await pool.query(
        `INSERT INTO character (mal_id, name) VALUES ($1, 'Qkeyset')`,
        [id]
      )
      try {
        const one = await source.after(
          paging.afterIdOf(layout, 1) ?? null,
          50_000,
          paging.untilIdOf(layout, 1)
        )
        const two = await source.after(
          paging.afterIdOf(layout, 2) ?? null,
          50_000,
          paging.untilIdOf(layout, 2)
        )
        const ids = [...one, ...two].map((row) => row.id)
        expect(new Set(ids).size).toBe(ids.length)
        expect(one.map((row) => row.id)).toContain(id)
        expect(one.map((row) => row.id)).toContain(first)
        expect(two.map((row) => row.id)).not.toContain(first)
        expect(Math.max(...one.map((row) => row.id))).toBe(first)
      } finally {
        await pool.query('DELETE FROM character WHERE mal_id = $1', [id])
        await pool.end()
      }
    })
  }
)
