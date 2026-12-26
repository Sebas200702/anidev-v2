/**
 * Chapters published in a span of days.
 *
 * @module domains/manga/repositories/manga-calendar/repository
 * @remarks A publication date has no hour. The `safe` floor applies: the page
 * is shared by every visitor.
 */
import { db } from '@db/client'
import { MANGA_MAGAZINE_ROLE } from '@manga/constants'
import { alias, safeMangaSql } from '@people/repositories/shared'
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { wrapDb } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import type { CalendarChapterRow } from './types'

const m = alias('m')

/** Upper bound of one week's cards. */
const ROW_CAP = 400

export const mangaCalendarRepository = {
  /** One row per manga and day, the best-known works first. */
  findPublished: (from: string, to: string): Promise<CalendarChapterRow[]> =>
    wrapDb('[MANGA_CALENDAR]', {}, async () => {
      const { rows } = await db.execute(
        sql`SELECT m.mal_id AS "malId", m.title, m.score,
            to_char(c.published_at, 'YYYY-MM-DD') AS date,
            (SELECT pt.title FROM manga_producer mp
              JOIN producer_title pt ON pt.producer_id = mp.producer_id
                AND pt.type = ${DEFAULT_PRODUCER_TITLE_TYPE}
              WHERE mp.manga_id = m.mal_id AND mp.role = ${MANGA_MAGAZINE_ROLE}
              ORDER BY pt.id LIMIT 1) AS magazine,
            (SELECT array_agg(g.name ORDER BY g.mal_id) FROM manga_genre mg
              JOIN genre g ON g.mal_id = mg.genre_id
              WHERE mg.manga_id = m.mal_id) AS genres
          FROM (SELECT DISTINCT manga_id, published_at FROM manga_chapter_info
              WHERE published_at BETWEEN ${from} AND ${to}) c
          JOIN manga m ON m.mal_id = c.manga_id
          WHERE ${safeMangaSql(m)}
          ORDER BY c.published_at, m.members DESC NULLS LAST, m.mal_id
          LIMIT ${ROW_CAP}`
      )
      return rows as unknown as CalendarChapterRow[]
    }),
}
