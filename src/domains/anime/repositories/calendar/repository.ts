/**
 * Data access of the calendar.
 *
 * @module domains/anime/repositories/calendar/repository
 * @remarks Every query keeps the `safe` floor: the page is shared by every
 * visitor.
 */
import { db } from '@db/client'
import { alias, safeAnimeSql } from '@people/repositories/shared'
import { wrapDb } from '@shared/errors/db-errors'
import { sql, type SQL } from 'drizzle-orm'
import type { AiredEpisode } from '@anime/utils/calendar-week'
import { calendarColumns } from './columns'
import type {
  CalendarAnimeRow,
  CalendarWeeklyRow,
  SeasonCountRow,
} from './types'

const a = alias('a')

const run = async <T>(label: string, query: SQL): Promise<T[]> =>
  wrapDb(label, {}, async () => (await db.execute(query)).rows as T[])

export const calendarRepository = {
  /**
   * Anime with a weekly slot that air at some point between both dates.
   * Movies and music videos have no weekly slot.
   */
  findWeekly: (from: string, to: string): Promise<CalendarWeeklyRow[]> =>
    run<CalendarWeeklyRow>(
      '[CALENDAR_WEEKLY]',
      sql`SELECT ${calendarColumns}, NULL AS synopsis,
          (SELECT max(e.number) FROM episode e
            WHERE e.anime_id = a.mal_id AND coalesce(e.aired, '') <> '')
            AS "lastDated"
        FROM anime a
        WHERE ${safeAnimeSql(a)} AND coalesce(a.broadcast_day, '') <> ''
          AND coalesce(a.type, '') NOT IN ('Movie', 'Music')
          AND (a.aired_from IS NULL
            OR a.aired_from < ${to}::date + 1)
          AND (a.status = 'Currently Airing'
            OR a.aired_to >= ${from}::date
            OR (a.status = 'Not yet aired' AND a.aired_from >= ${from}::date))
        ORDER BY a.members DESC NULLS LAST, a.mal_id`
    ),

  /** Episodes aired between both dates of the given anime. */
  async findAired(
    ids: readonly number[],
    from: string,
    to: string
  ): Promise<AiredEpisode[]> {
    if (ids.length === 0) return []
    const list = sql.join(
      ids.map((id) => sql`${id}`),
      sql`, `
    )
    return run<AiredEpisode>(
      '[CALENDAR_AIRED]',
      sql`SELECT anime_id AS "animeId", number, left(aired, 10) AS aired
        FROM episode
        WHERE anime_id IN (${list})
          AND left(aired, 10) BETWEEN ${from} AND ${to}`
    )
  },

  /** Every title that premieres in a season, music videos included. */
  findSeason: (season: string, year: number): Promise<CalendarAnimeRow[]> =>
    run<CalendarAnimeRow>(
      '[CALENDAR_SEASON]',
      sql`SELECT ${calendarColumns}, left(a.synopsis, 420) AS synopsis
        FROM anime a
        WHERE a.year = ${year} AND lower(a.season) = ${season}
          AND ${safeAnimeSql(a)}
        ORDER BY a.members DESC NULLS LAST, a.mal_id`
    ),

  findSeasonCounts: (year: number): Promise<SeasonCountRow[]> =>
    run<SeasonCountRow>(
      '[CALENDAR_SEASON_COUNTS]',
      sql`SELECT lower(a.season) AS season, count(*)::int AS count
        FROM anime a
        WHERE a.year = ${year} AND ${safeAnimeSql(a)}
          AND coalesce(a.type, '') <> 'Music'
        GROUP BY lower(a.season)`
    ),
}
