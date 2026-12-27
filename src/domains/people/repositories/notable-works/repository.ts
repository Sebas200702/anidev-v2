/**
 * Every work a person is credited on, with all its titles, in one query.
 *
 * @module domains/people/repositories/notable-works/repository
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import { alias, safeAnimeSql, safeMangaSql } from '@people/repositories/shared'
import type { CreditTitleRow } from '@people/utils/notable-works'
import { sql } from 'drizzle-orm'

/** Repository of the works a notable work name may mean. */
export const notableWorksRepository = {
  /**
   * Loads the staff and voice credits of a person (`safe` floor applied).
   *
   * @param malId - MyAnimeList person id
   * @returns One row per work, with its synonyms and roles
   * @throws {InfraError} On database failure
   */
  async getCreditTitles(malId: number): Promise<CreditTitleRow[]> {
    return wrapDb('[GET_PERSON_CREDIT_TITLES]', { malId }, async () => {
      const result = await db.execute<CreditTitleRow>(sql`
        WITH anime_work AS (
          SELECT anime_id AS id, role FROM anime_staff WHERE staff_id = ${malId}
          UNION ALL
          SELECT ac.anime_id, 'Voice ' || ac.role FROM character_voice_actor v
          JOIN anime_character ac ON ac.character_id = v.character_id
          WHERE v.staff_id = ${malId}
        )
        SELECT 'anime' AS medium, w.mal_id AS "malId", w.title,
          w.title_english AS "titleEnglish", w.title_japanese AS "titleJapanese",
          (SELECT array_agg(s.title) FROM anime_title_synonym s
            WHERE s.anime_id = w.mal_id) AS synonyms,
          w.type, w.year, w.score, w.members,
          array_agg(DISTINCT c.role) AS positions
        FROM anime_work c JOIN anime w ON w.mal_id = c.id
        WHERE ${safeAnimeSql(alias('w'))}
        GROUP BY w.mal_id
        UNION ALL
        SELECT 'manga', w.mal_id, w.title, w.title_english, w.title_japanese,
          (SELECT array_agg(s.title) FROM manga_title_synonym s
            WHERE s.manga_id = w.mal_id),
          w.type, w.year, w.score, w.members,
          array_agg(DISTINCT c.role)
        FROM manga_staff c JOIN manga w ON w.mal_id = c.manga_id
        WHERE c.staff_id = ${malId} AND ${safeMangaSql(alias('w'))}
        GROUP BY w.mal_id`)
      return result.rows
    })
  },
}
