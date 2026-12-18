/**
 * Narrow reads of the cast and staff ids an Open Graph card draws.
 *
 * @module domains/manga/repositories/og-manga-cast/repository
 */
import { db } from '@db/client'
import { PROVISIONAL_CHARACTER_NAME_PREFIX } from '@anime/constants'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'

type IdRow = {
  id: number
}

/** First `limit` cast and staff ids of a manga, in page order. */
export const ogMangaCastRepository = {
  /**
   * Characters as the characters tab lists them: Main, Supporting,
   * Background, the rest; then by name. Provisional placeholders never show.
   *
   * @param mangaId - MyAnimeList id of the work
   * @param limit - Avatars the card draws
   * @throws {InfraError} (`[GET_OG_MANGA_CHARACTER_IDS]`)
   */
  async getCharacterIds(mangaId: number, limit: number): Promise<number[]> {
    try {
      const result = await db.execute<IdRow>(sql`
        SELECT mc.character_id AS id
        FROM manga_character mc
        JOIN character c ON c.mal_id = mc.character_id
        WHERE mc.manga_id = ${mangaId}
          AND c.name NOT LIKE ${`${PROVISIONAL_CHARACTER_NAME_PREFIX}%`}
        GROUP BY mc.character_id, c.name
        ORDER BY min(CASE mc.role WHEN 'Main' THEN 0 WHEN 'Supporting' THEN 1
          WHEN 'Background' THEN 2 ELSE 3 END), c.name
        LIMIT ${limit}`)
      return result.rows.map(({ id }) => id)
    } catch (error) {
      throw dbError('[GET_OG_MANGA_CHARACTER_IDS]', { mangaId }, error)
    }
  },

  /**
   * Staff members credited on a work, in the order of the staff tab.
   *
   * @param mangaId - MyAnimeList id of the work
   * @param limit - Avatars the card draws
   * @throws {InfraError} (`[GET_OG_MANGA_STAFF_IDS]`)
   */
  async getStaffIds(mangaId: number, limit: number): Promise<number[]> {
    try {
      const result = await db.execute<IdRow>(sql`
        SELECT ms.staff_id AS id
        FROM manga_staff ms
        JOIN staff s ON s.mal_id = ms.staff_id
        WHERE ms.manga_id = ${mangaId}
        GROUP BY ms.staff_id, s.name
        ORDER BY min(ms.role), s.name
        LIMIT ${limit}`)
      return result.rows.map(({ id }) => id)
    } catch (error) {
      throw dbError('[GET_OG_MANGA_STAFF_IDS]', { mangaId }, error)
    }
  },
}
