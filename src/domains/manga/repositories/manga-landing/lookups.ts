/**
 * Chapter numbers and first author of the manga landing, spread into
 * `mangaLandingRepository`.
 *
 * @module domains/manga/repositories/manga-landing/lookups
 */
import { sql } from 'drizzle-orm'
import { run } from './run'
import type { ChapterNumberRow } from './types'

export const mangaLandingLookups = {
  /** Highest chapter number each work published on the given date. */
  async findChapterNumbers(
    pairs: readonly { malId: number; date: string }[]
  ): Promise<ChapterNumberRow[]> {
    if (pairs.length === 0) return []
    const keys = sql.join(
      pairs.map(({ malId, date }) => sql`(${malId}, ${date}::date)`),
      sql`, `
    )
    return run<ChapterNumberRow>(
      '[MANGA_LANDING_CHAPTER_NUMBERS]',
      sql`SELECT manga_id AS "malId",
          to_char(published_at, 'YYYY-MM-DD') AS date,
          max(number)::text AS number
        FROM manga_chapter_info
        WHERE (manga_id, published_at) IN (${keys})
        GROUP BY manga_id, published_at`
    )
  },

  /** First credited author of a work. */
  async findAuthor(malId: number): Promise<string | null> {
    const rows = await run<{ name: string }>(
      '[MANGA_LANDING_AUTHOR]',
      sql`SELECT s.name FROM manga_staff ms
        JOIN staff s ON s.mal_id = ms.staff_id
        WHERE ms.manga_id = ${malId}
        ORDER BY s.mal_id LIMIT 1`
    )
    return rows[0]?.name ?? null
  },
}
