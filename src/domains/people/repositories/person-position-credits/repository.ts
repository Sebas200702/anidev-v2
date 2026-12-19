/**
 * Data access for the works where a person holds one position.
 *
 * @module domains/people/repositories/person-position-credits/repository
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import {
  alias,
  safeAnimeSql,
  safeMangaSql,
} from '@people/repositories/shared/sql'
import type { PersonCreditRow } from '@people/types'
import { sql } from 'drizzle-orm'

const safeAnimeWork = safeAnimeSql(alias('w'))
const safeMangaWork = safeMangaSql(alias('w'))

/** Repository behind the positions list's drill-down. */
export const personPositionCreditsRepository = {
  /**
   * Lists the `safe` anime and manga where a person holds a position, newest
   * first. The source joins the positions of a work in one `role` text
   * (`Director, Script`), so it is split on commas and matched exactly, the
   * same way the position counts are built.
   *
   * @param malId - MyAnimeList person id
   * @param position - Position name as listed (`Theme Song Performance`)
   * @param limit - Maximum rows
   * @param offset - Rows skipped (the page start)
   * @returns Credit rows; `positions` holds every position held on the work
   * @throws {InfraError} On database failure
   */
  async getPositionCredits(
    malId: number,
    position: string,
    limit: number,
    offset = 0
  ): Promise<PersonCreditRow[]> {
    return wrapDb(
      '[GET_PERSON_POSITION_CREDITS]',
      { malId, position },
      async () => {
        const result = await db.execute<PersonCreditRow>(sql`
        WITH credits AS (
          SELECT 'anime' AS medium, w.mal_id AS "malId", w.title,
            w.title_english AS "titleEnglish", w.title_japanese AS "titleJapanese",
            w.year, w.score, s.role
          FROM anime_staff s JOIN anime w ON w.mal_id = s.anime_id
          WHERE s.staff_id = ${malId} AND ${safeAnimeWork}
          UNION ALL
          SELECT 'manga', w.mal_id, w.title, w.title_english, w.title_japanese, w.year, w.score, s.role
          FROM manga_staff s JOIN manga w ON w.mal_id = s.manga_id
          WHERE s.staff_id = ${malId} AND ${safeMangaWork}
        )
        SELECT medium, "malId", title, "titleEnglish", "titleJapanese", year, score, array_agg(DISTINCT role) AS positions
        FROM credits
        WHERE ${position} IN (SELECT trim(unnest(string_to_array(role, ','))))
        GROUP BY medium, "malId", title, "titleEnglish", "titleJapanese", year, score
        ORDER BY year DESC NULLS LAST, title, "malId"
        LIMIT ${limit} OFFSET ${offset}`)
        return result.rows
      }
    )
  },
}
