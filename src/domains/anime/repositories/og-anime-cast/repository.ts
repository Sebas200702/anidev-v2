/**
 * Narrow reads of the cast and staff ids an Open Graph card draws.
 *
 * @module domains/anime/repositories/og-anime-cast/repository
 */
import { db } from '@db/client'
import { PROVISIONAL_CHARACTER_NAME_PREFIX } from '@anime/constants'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'

/** Candidates read per avatar, so placeholders cannot starve the row. */
const CANDIDATES = 4

type IdRow = {
  id: number
}

/** First `limit` cast and staff ids of an anime, in page order. */
export const ogAnimeCastRepository = {
  /**
   * Characters in the order of the characters tab: Main, Supporting, the
   * rest, then by id; provisional placeholders never show.
   *
   * @param animeId - MyAnimeList identifier
   * @param limit - Avatars the card draws
   * @throws {InfraError} (`[GET_OG_ANIME_CHARACTER_IDS]`)
   */
  async getCharacterIds(animeId: number, limit: number): Promise<number[]> {
    try {
      // Rank on the link table alone (index-only), keep a short candidate
      // list, then probe `character` for those few rows: reading the names
      // of the whole cast just to drop a rare placeholder cost ~150 lookups.
      const result = await db.execute<IdRow>(sql`
        SELECT t.id
        FROM (
          SELECT ac.character_id AS id,
            min(CASE ac.role WHEN 'Main' THEN 0 WHEN 'Supporting' THEN 1
              ELSE 2 END) AS rank
          FROM anime_character ac
          WHERE ac.anime_id = ${animeId}
          GROUP BY ac.character_id
          ORDER BY rank, ac.character_id
          LIMIT ${limit * CANDIDATES}) t
        JOIN character c ON c.mal_id = t.id
        WHERE c.name NOT LIKE ${`${PROVISIONAL_CHARACTER_NAME_PREFIX}%`}
        ORDER BY t.rank, t.id
        LIMIT ${limit}`)
      return result.rows.map(({ id }) => id)
    } catch (error) {
      throw dbError('[GET_OG_ANIME_CHARACTER_IDS]', { animeId }, error)
    }
  },

  /**
   * Staff members credited on an anime, by id.
   *
   * @param animeId - MyAnimeList identifier
   * @param limit - Avatars the card draws
   * @throws {InfraError} (`[GET_OG_ANIME_STAFF_IDS]`)
   */
  async getStaffIds(animeId: number, limit: number): Promise<number[]> {
    try {
      const result = await db.execute<IdRow>(sql`
        SELECT s.mal_id AS id
        FROM staff s
        WHERE s.mal_id IN (
          SELECT staff_id FROM anime_staff WHERE anime_id = ${animeId})
        ORDER BY s.mal_id
        LIMIT ${limit}`)
      return result.rows.map(({ id }) => id)
    } catch (error) {
      throw dbError('[GET_OG_ANIME_STAFF_IDS]', { animeId }, error)
    }
  },
}
