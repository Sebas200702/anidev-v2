/**
 * Data access for the anime that can supply the banner of a character or
 * person page.
 *
 * @module domains/people/repositories/backdrop-anime/repository
 */
import { ANIME_BACKDROP_CANDIDATE_LIMIT } from '@anime/constants'
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { alias, safeAnimeSql } from '@people/repositories/shared/sql'
import { sql } from 'drizzle-orm'

const safeAnime = safeAnimeSql(alias('a'))

/** Repository of backdrop candidates: `safe` anime, most members first. */
export const backdropAnimeRepository = {
  /**
   * Anime a character appears in.
   *
   * @param malId - MyAnimeList character id
   * @returns Up to {@link ANIME_BACKDROP_CANDIDATE_LIMIT} anime ids
   * @throws {InfraError} On database failure
   */
  async getCharacterAnimeIds(malId: number): Promise<number[]> {
    try {
      const result = await db.execute<{ malId: number }>(sql`
        SELECT DISTINCT a.mal_id AS "malId", a.members
        FROM anime_character ac JOIN anime a ON a.mal_id = ac.anime_id
        WHERE ac.character_id = ${malId} AND ${safeAnime}
        ORDER BY a.members DESC NULLS LAST, a.mal_id
        LIMIT ${ANIME_BACKDROP_CANDIDATE_LIMIT}`)
      return result.rows.map(({ malId: animeId }) => animeId)
    } catch (error) {
      throw dbError('[GET_CHARACTER_BACKDROP_ANIME]', { malId }, error)
    }
  },

  /**
   * Anime a person worked on: staff credits plus the anime of the
   * characters they voice.
   *
   * @param malId - MyAnimeList person id
   * @returns Up to {@link ANIME_BACKDROP_CANDIDATE_LIMIT} anime ids
   * @throws {InfraError} On database failure
   */
  async getPersonAnimeIds(malId: number): Promise<number[]> {
    try {
      const result = await db.execute<{ malId: number }>(sql`
        SELECT a.mal_id AS "malId", a.members FROM (
          SELECT anime_id FROM anime_staff WHERE staff_id = ${malId}
          UNION
          SELECT ac.anime_id FROM character_voice_actor cva
          JOIN anime_character ac ON ac.character_id = cva.character_id
          WHERE cva.staff_id = ${malId}
        ) credits JOIN anime a ON a.mal_id = credits.anime_id
        WHERE ${safeAnime}
        ORDER BY a.members DESC NULLS LAST, a.mal_id
        LIMIT ${ANIME_BACKDROP_CANDIDATE_LIMIT}`)
      return result.rows.map(({ malId: animeId }) => animeId)
    } catch (error) {
      throw dbError('[GET_PERSON_BACKDROP_ANIME]', { malId }, error)
    }
  },
}
