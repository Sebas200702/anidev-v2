/**
 * Chapters published in a span of days.
 *
 * @module domains/manga/repositories/manga-calendar/repository
 * @remarks A publication date has no hour. The `safe` floor applies: the page
 * is shared by every visitor.
 */
import { db } from '@db/client'
import { alias, safeMangaSql } from '@people/repositories/shared'
import { wrapDb } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import type { CalendarChapterRow } from './types'

const m = alias('m')

/** Cards kept per day; a week-wide cap would empty its last days. */
const DAY_CAP = 40

/**
 * Platforms repost finished works years later; those dates are not new
 * chapters. Months after the work ended during which a date still counts.
 */
const REPOST_AFTER_MONTHS = 6

export const mangaCalendarRepository = {
  /**
   * One row per manga and day, by date and then most followed, each date
   * capped. Ranking happens first so genres run for kept rows only.
   * `dayTotal` counts the date before the cap.
   */
  findPublished: (from: string, to: string): Promise<CalendarChapterRow[]> =>
    wrapDb('[MANGA_CALENDAR]', {}, async () => {
      const { rows } = await db.execute(
        sql`SELECT m.mal_id AS "malId", m.title, m.score,
            to_char(r.published_at, 'YYYY-MM-DD') AS date,
            NULLIF(m.serialization, '') AS magazine,
            r.day_total AS "dayTotal",
            (SELECT array_agg(g.name ORDER BY g.mal_id) FROM manga_genre mg
              JOIN genre g ON g.mal_id = mg.genre_id
              WHERE mg.manga_id = m.mal_id) AS genres
          FROM (SELECT c.manga_id, c.published_at,
              count(*) OVER (PARTITION BY c.published_at)::int AS day_total,
              row_number() OVER (
                PARTITION BY c.published_at
                ORDER BY m.members DESC NULLS LAST, m.mal_id
              ) AS position
            FROM (SELECT DISTINCT manga_id, published_at FROM manga_chapter_info
                WHERE published_at BETWEEN ${from} AND ${to}) c
            JOIN manga m ON m.mal_id = c.manga_id
            WHERE ${safeMangaSql(m)}
              AND (m.status IS DISTINCT FROM 'finished'
                OR m.published_to IS NULL
                OR c.published_at <= m.published_to
                  + make_interval(months => ${REPOST_AFTER_MONTHS}))) r
          JOIN manga m ON m.mal_id = r.manga_id
          WHERE r.position <= ${DAY_CAP}
          ORDER BY r.published_at, m.members DESC NULLS LAST, m.mal_id`
      )
      return rows as unknown as CalendarChapterRow[]
    }),
}
