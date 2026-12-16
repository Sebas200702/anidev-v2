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
          const rows = await source.after(after ?? null, PAGE)
          if (page < pages) expect(rows).toHaveLength(PAGE)
          seen.push(...rows.map((row) => row.id))
        }
        expect(seen).toEqual(everything)
      })
    })
  }
)
