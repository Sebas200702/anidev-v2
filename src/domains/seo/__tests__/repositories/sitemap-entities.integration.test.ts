/**
 * Integration tests for the entity sitemap segments against a real Postgres.
 *
 * @module domains/seo/__tests__/repositories/sitemap-entities.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); expects `db:migrate` + `db:seed:e2e`.
 */
import { beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

const PATTERNS: Record<string, RegExp> = {
  manga: /^\/manga\/\d+(\/[^/?#\s]+)?$/,
  character: /^\/character\/\d+\/[^/?#\s]+$/,
  staff: /^\/staff\/\d+\/[^/?#\s]+$/,
  studio: /^\/studio\/\d+\/[^/?#\s]+$/,
  magazine: /^\/magazine\/\d+\/[^/?#\s]+$/,
  artist: /^\/artist\/\d+\/[^/?#\s]+$/,
  music: /^\/music\/\d+(\/[^/?#\s]+)?$/,
}

/** SQL returning one id that the page's floor hides (or nothing). */
const UNSAFE: Record<string, string> = {
  manga: `SELECT mal_id AS id FROM manga WHERE is_adult LIMIT 1`,
  music: `SELECT id FROM music WHERE NOT is_safe LIMIT 1`,
  character: `SELECT mal_id AS id FROM character WHERE name LIKE 'Personaje %' LIMIT 1`,
  artist: `SELECT ar.id FROM artist ar WHERE NOT EXISTS (
    SELECT 1 FROM music_artist ma JOIN music mu ON mu.id = ma.music_id
    WHERE ma.artist_id = ar.id AND mu.is_safe) LIMIT 1`,
  studio: `SELECT p.mal_id AS id FROM producer p WHERE NOT EXISTS (
    SELECT 1 FROM anime_producer c WHERE c.producer_id = p.mal_id
      AND c.role = 'studio') LIMIT 1`,
  magazine: `SELECT p.mal_id AS id FROM producer p WHERE NOT EXISTS (
    SELECT 1 FROM manga_producer c WHERE c.producer_id = p.mal_id
      AND c.role = 'serialization') LIMIT 1`,
}

describe.skipIf(!enabled)('entity sitemap segments (integration)', () => {
  let segments: typeof import('@seo/config')['SITEMAP_SEGMENTS']
  let repo: typeof import('@seo/repositories/sitemap-entities')['sitemapEntitiesRepository']
  let pool: import('pg').Pool

  /** Every eligible row of a family, whatever its source kind. */
  const allRows = async (name: string) => {
    const source = repo[name as keyof typeof repo]
    if ('all' in source) return source.all()
    const rows: { id: number; name: string | null }[] = []
    for (let after: number | null = null; ; ) {
      const page: typeof rows = await source.after(after, 5_000)
      rows.push(...page)
      if (page.length < 5_000) return rows
      after = page[page.length - 1].id
    }
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    segments = (await import('@seo/config')).SITEMAP_SEGMENTS
    repo = (await import('@seo/repositories/sitemap-entities'))
      .sitemapEntitiesRepository
    return () => pool.end()
  })

  describe.each(Object.keys(PATTERNS))('%s', (name) => {
    it('counts, pages and builds canonical slug URLs', async () => {
      const segment = segments.find((entry) => entry.name === name)
      expect(segment).toBeDefined()

      const t0 = performance.now()
      const pages = await segment?.countPages()
      const t1 = performance.now()
      const urls = (await segment?.getPage(1)) ?? []
      const t2 = performance.now()
      const rows = (await allRows(name)).length
      console.info(
        `[sitemap:${name}] rows=${rows} pages=${pages} ` +
          `countPages=${Math.round(t1 - t0)}ms getPage1=${Math.round(t2 - t1)}ms ` +
          `urls=${urls.length}`
      )

      expect(rows).toBeGreaterThanOrEqual(0)
      expect(pages).toBeGreaterThanOrEqual(1)
      for (const { path } of urls) expect(path).toMatch(PATTERNS[name])
      expect(new Set(urls.map(({ path }) => path)).size).toBe(urls.length)
    }, 60_000)

    it.skipIf(!UNSAFE[name])(
      'does not leak an unsafe row',
      async () => {
        const unsafe = await pool.query<{ id: number }>(UNSAFE[name])
        if (unsafe.rowCount === 0) return
        const ids = (await allRows(name)).map((row) => row.id)
        expect(ids).not.toContain(unsafe.rows[0].id)
      },
      60_000
    )
  })
})
