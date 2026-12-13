/**
 * Data access for the aggregates of a person page: anime per decade,
 * positions held, dub languages and alternative names.
 *
 * @module domains/people/repositories/person-stats/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { voicedCharactersSql } from '@people/repositories/person-voices'
import {
  alias,
  safeAnimeSql,
  safeMangaSql,
} from '@people/repositories/shared/sql'
import type {
  PersonDecadeRow,
  PersonLanguageRow,
  PersonPositionRow,
} from '@people/types'
import { sql } from 'drizzle-orm'

const safeAnime = safeAnimeSql(alias('a'))
const safeAnimeCredit = safeAnimeSql(alias('w'))
const safeMangaCredit = safeMangaSql(alias('w'))

/** Repository of the per-person aggregates (`safe` floor on every work). */
export const personStatsRepository = {
  /**
   * Counts the distinct anime where a person's voiced characters appear,
   * per decade of the anime year. Anime without a year are left out.
   *
   * @param malId - MyAnimeList person id
   * @returns One row per decade, oldest first
   * @throws {InfraError} On database failure
   */
  async getAnimeByDecade(malId: number): Promise<PersonDecadeRow[]> {
    try {
      const result = await db.execute<PersonDecadeRow>(sql`
        SELECT (a.year / 10 * 10)::int AS decade,
          count(DISTINCT a.mal_id)::int AS count
        FROM character_voice_actor cva
        JOIN anime_character ac ON ac.character_id = cva.character_id
        JOIN anime a ON a.mal_id = ac.anime_id
        WHERE cva.staff_id = ${malId} AND a.year IS NOT NULL AND ${safeAnime}
        GROUP BY 1 ORDER BY 1`)
      return result.rows
    } catch (error) {
      throw dbError('[GET_PERSON_DECADES]', { malId }, error)
    }
  },

  /**
   * Counts the distinct anime where a person's voiced characters appear.
   *
   * @param malId - MyAnimeList person id
   * @returns Total voiced anime (including those without a year)
   * @throws {InfraError} On database failure
   */
  async countVoicedAnime(malId: number): Promise<number> {
    try {
      const result = await db.execute<{ total: number }>(sql`
        SELECT count(DISTINCT a.mal_id)::int AS total
        FROM character_voice_actor cva
        JOIN anime_character ac ON ac.character_id = cva.character_id
        JOIN anime a ON a.mal_id = ac.anime_id
        WHERE cva.staff_id = ${malId} AND ${safeAnime}`)
      return result.rows[0]?.total ?? 0
    } catch (error) {
      throw dbError('[COUNT_PERSON_VOICED_ANIME]', { malId }, error)
    }
  },

  /**
   * Lists the positions a person holds, with the works each appears in. The
   * source joins the positions of one work in a single `role` text
   * (`Director, Script`), so it is split on commas first.
   *
   * @param malId - MyAnimeList person id
   * @returns Positions, most frequent first
   * @throws {InfraError} On database failure
   */
  async getPositions(malId: number): Promise<PersonPositionRow[]> {
    try {
      const result = await db.execute<PersonPositionRow>(sql`
        WITH credits AS (
          SELECT 'a' || s.anime_id AS work, s.role
          FROM anime_staff s JOIN anime w ON w.mal_id = s.anime_id
          WHERE s.staff_id = ${malId} AND ${safeAnimeCredit}
          UNION ALL
          SELECT 'm' || s.manga_id, s.role
          FROM manga_staff s JOIN manga w ON w.mal_id = s.manga_id
          WHERE s.staff_id = ${malId} AND ${safeMangaCredit}
        ), split AS (
          SELECT work, trim(unnest(string_to_array(role, ','))) AS name FROM credits
        )
        SELECT name, count(DISTINCT work)::int AS count
        FROM split WHERE name <> '' GROUP BY name ORDER BY count DESC, name`)
      return result.rows
    } catch (error) {
      throw dbError('[GET_PERSON_POSITIONS]', { malId }, error)
    }
  },

  /**
   * Counts a person's voice roles per dub language, Japanese first.
   *
   * @param malId - MyAnimeList person id
   * @returns One row per language
   * @throws {InfraError} On database failure
   */
  async getLanguages(malId: number): Promise<PersonLanguageRow[]> {
    try {
      const result = await db.execute<PersonLanguageRow>(sql`
        SELECT language, count(*)::int AS count
        FROM (${voicedCharactersSql(malId)}) v
        GROUP BY language
        ORDER BY language <> 'Japanese', count DESC, language`)
      return result.rows
    } catch (error) {
      throw dbError('[GET_PERSON_LANGUAGES]', { malId }, error)
    }
  },

  /**
   * Lists the alternative names of a person.
   *
   * @param malId - MyAnimeList person id
   * @returns Names as stored, alphabetically
   * @throws {InfraError} On database failure
   */
  async getAlternativeNames(malId: number): Promise<string[]> {
    try {
      const result = await db.execute<{ name: string }>(
        sql`SELECT name FROM staff_alternative_name WHERE staff_id = ${malId} ORDER BY name`
      )
      return result.rows.map(({ name }) => name)
    } catch (error) {
      throw dbError('[GET_PERSON_ALT_NAMES]', { malId }, error)
    }
  },
}
