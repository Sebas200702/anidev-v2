/**
 * Integration: the rewritten source-manga lookup equals the original query.
 *
 * @module domains/anime/__tests__/repositories/anime-source-manga.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Runs the legacy single-join query and the new
 * repository over a sample of manga-sourced anime and compares the chosen id.
 * The legacy query is taken without its blank-title false positive: an empty
 * English title used to match an arbitrary manga with an empty English title.
 *
 * Run locally: `RUN_DB_TESTS=1 bun run vitest run anime-source-manga.integration`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const LEGACY = `
  SELECT m.mal_id AS "malId"
  FROM anime a
  JOIN manga m ON (
    (a.title <> '' AND lower(m.title) = lower(a.title))
    OR (a.title_english <> '' AND lower(m.title_english) = lower(a.title_english)))
  WHERE a.mal_id = $1
    AND a.source ILIKE '%manga%'
    AND NOT EXISTS (SELECT 1 FROM manga_genre mg
      JOIN genre g ON g.mal_id = mg.genre_id
      WHERE mg.manga_id = m.mal_id
        AND g.name IN ('Hentai', 'Erotica', 'Rx - Hentai'))
  ORDER BY m.members DESC NULLS LAST, m.mal_id
  LIMIT 1`

describe.skipIf(!enabled)(
  'anime source manga (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let repo: typeof import('@anime/repositories/anime-source-manga')['animeSourceMangaRepository']

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })
      ;({ animeSourceMangaRepository: repo } = await import(
        '@anime/repositories/anime-source-manga'
      ))
    })

    afterAll(async () => {
      await pool.end()
    })

    it('matches the legacy query for a sample of anime', async () => {
      const { rows } = await pool.query<{ mal_id: number }>(
        `(SELECT mal_id FROM anime WHERE source ILIKE '%manga%'
          ORDER BY members DESC NULLS LAST LIMIT 40)
       UNION ALL
       (SELECT mal_id FROM anime WHERE source ILIKE '%manga%'
          ORDER BY mal_id LIMIT 20)
       UNION ALL
       (SELECT mal_id FROM anime WHERE source ILIKE '%manga%'
          AND title_english = '' ORDER BY mal_id LIMIT 20)
       UNION ALL
       (SELECT mal_id FROM anime WHERE source NOT ILIKE '%manga%' LIMIT 5)`
      )
      for (const { mal_id } of rows) {
        const legacy = await pool.query(LEGACY, [mal_id])
        expect((await repo.findSourceManga(mal_id))?.malId ?? null).toBe(
          legacy.rows[0]?.malId ?? null
        )
      }
    })
  }
)
