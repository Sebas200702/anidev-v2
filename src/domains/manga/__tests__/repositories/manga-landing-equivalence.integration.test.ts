/**
 * Integration: the rewritten landing queries answer like the ones they
 * replaced.
 *
 * @module domains/manga/__tests__/repositories/manga-landing-equivalence.integration
 * @remarks Opt-in (`RUN_DB_TESTS`), read only. The legacy SQL is kept here as
 * the reference; `findTypes` and `findMagazines` did not change.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Pool } from 'pg'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: process.env.DATABASE_URL, NODE_ENV: 'test' },
}))

const COVER = `EXISTS (SELECT 1 FROM manga_media mm
  WHERE mm.manga_id = m.mal_id AND mm.media_type = 'cover')`
const NAMES = `('Shounen', 'Seinen', 'Shoujo', 'Josei')`

const LEGACY_SHELF = `SELECT s."malId", s.title, f.id AS "chapterId",
    f.number AS "chapterNumber"
  FROM (SELECT m.mal_id AS "malId", m.title, m.members FROM manga m
    WHERE NOT m.is_adult AND ${COVER}
      AND EXISTS (SELECT 1 FROM manga_chapter c WHERE c.manga_id = m.mal_id)
    ORDER BY m.members DESC NULLS LAST, m.mal_id
    LIMIT $1) s
  CROSS JOIN LATERAL (SELECT c.id, c.number FROM manga_chapter c
    WHERE c.manga_id = s."malId"
    ORDER BY count(*) OVER (PARTITION BY c.language) DESC, c.language,
      c.number, c.id
    LIMIT 1) f
  ORDER BY s.members DESC NULLS LAST, s."malId"`

const LEGACY_DEMOGRAPHICS = `SELECT l.name, count(*)::int AS count,
    (array_agg(m.mal_id ORDER BY m.members DESC NULLS LAST, m.mal_id)
      FILTER (WHERE ${COVER}))[1:3] AS "coverIds"
  FROM (SELECT md.manga_id, d.name FROM manga_demographic md
      JOIN demographic d ON d.mal_id = md.demographic_id
      WHERE d.name IN ${NAMES}
    UNION
    SELECT mg.manga_id, g.name FROM manga_genre mg
      JOIN genre g ON g.mal_id = mg.genre_id
      WHERE g.name IN ${NAMES}
        AND g.name IN (SELECT name FROM demographic)) l
  JOIN manga m ON m.mal_id = l.manga_id
  WHERE NOT m.is_adult
  GROUP BY l.name`

const byName = <T extends { name: string }>(rows: T[]) =>
  rows.toSorted((a, b) => a.name.localeCompare(b.name))

describe.skipIf(!process.env.RUN_DB_TESTS)('manga landing rewrites', () => {
  let repo: (typeof import('@manga/repositories/manga-landing'))['mangaLandingRepository']
  let pool: Pool

  beforeAll(async () => {
    repo = (await import('@manga/repositories/manga-landing'))
      .mangaLandingRepository
    const { Pool: PgPool } = (await import('pg')).default
    pool = new PgPool({ connectionString: process.env.DATABASE_URL })
  })

  afterAll(() => pool.end())

  it.each([1, 20, 200])('findShelf(%i)', async (limit) => {
    const legacy = await pool.query(LEGACY_SHELF, [limit])

    expect(await repo.findShelf(limit)).toEqual(legacy.rows)
  })

  it('findDemographics', async () => {
    const legacy = await pool.query(LEGACY_DEMOGRAPHICS)

    expect(byName(await repo.findDemographics())).toEqual(byName(legacy.rows))
  }, 30_000)
})
