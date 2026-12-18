/**
 * Data access for the anime a person voices in one decade.
 *
 * @module domains/people/repositories/person-decade-anime/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import {
  alias,
  PROVISIONAL_NAME_PATTERN,
  safeAnimeSql,
} from '@people/repositories/shared/sql'
import type { PersonCreditRow } from '@people/types'
import { sql } from 'drizzle-orm'

const safeAnime = safeAnimeSql(alias('a'))

/** Repository behind the decade chart's drill-down. */
export const personDecadeAnimeRepository = {
  /**
   * Lists the distinct `safe` anime where the characters a person voices
   * appear, within one decade of the anime year, newest first. `positions`
   * carries up to 3 voiced characters (`Taichi Yagami`, name order flipped).
   *
   * @param malId - MyAnimeList person id
   * @param decade - First year of the decade (`2010`)
   * @param limit - Maximum rows
   * @param offset - Rows skipped (the page start)
   * @returns Credit-shaped rows, same set the chart counted
   * @throws {InfraError} On database failure
   */
  async getAnimeInDecade(
    malId: number,
    decade: number,
    limit: number,
    offset = 0
  ): Promise<PersonCreditRow[]> {
    try {
      const result = await db.execute<PersonCreditRow>(sql`
        SELECT 'anime' AS medium, a.mal_id AS "malId", a.title,
          a.title_english AS "titleEnglish", a.title_japanese AS "titleJapanese",
          a.year, a.score,
          (array_agg(DISTINCT regexp_replace(c.name, '^(.*), (.*)$', '\\2 \\1')))[1:3] AS positions
        FROM character_voice_actor cva
        JOIN anime_character ac ON ac.character_id = cva.character_id
        JOIN anime a ON a.mal_id = ac.anime_id
        JOIN character c ON c.mal_id = cva.character_id
        WHERE cva.staff_id = ${malId} AND ${safeAnime}
          AND a.year >= ${decade} AND a.year < ${decade + 10}
          AND c.name NOT LIKE ${PROVISIONAL_NAME_PATTERN}
        GROUP BY a.mal_id, a.title, a.title_english, a.title_japanese, a.year, a.score
        ORDER BY a.year DESC, a.score DESC NULLS LAST, a.mal_id
        LIMIT ${limit} OFFSET ${offset}`)
      return result.rows
    } catch (error) {
      throw dbError('[GET_PERSON_DECADE_ANIME]', { malId, decade }, error)
    }
  },
}
