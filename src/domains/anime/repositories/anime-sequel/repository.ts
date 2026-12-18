/**
 * Data access for the direct sequel of an anime.
 *
 * @module domains/anime/repositories/anime-sequel/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'

/** The title a sequel link points at. */
export type SequelRow = {
  malId: number
  title: string
  /** Surrogate id of episode 1, `null` while the catalog has none. */
  episodeId: number | null
  /** Title of episode 1, `null` while the catalog has none. */
  episodeTitle: string | null
}

/**
 * Repository for the title that continues an anime.
 *
 * @remarks
 * **Tables:** `anime_relation`, `anime`.
 */
export const animeSequelRepository = {
  /**
   * Loads the title one `Sequel` hop after `malId`.
   *
   * @param malId - MyAnimeList id of the anime that ended
   * @returns The earliest aired sequel, or `null` when there is none
   * @throws {InfraError} (`[GET_ANIME_SEQUEL]`)
   *
   * @remarks
   * A link may be stored on one side only, so a `Prequel` row pointing back
   * at `malId` counts too. Adult titles never come back.
   */
  async getDirectSequel(malId: number): Promise<SequelRow | null> {
    try {
      const { rows } = await db.execute<SequelRow>(sql`
        WITH links(sequel_id) AS (
          SELECT r.related_anime_id FROM anime_relation r
          WHERE r.anime_id = ${malId} AND r.relation_type = 'Sequel'
          UNION
          SELECT r.anime_id FROM anime_relation r
          WHERE r.related_anime_id = ${malId} AND r.relation_type = 'Prequel'
        )
        SELECT a.mal_id AS "malId", a.title AS "title",
               e.id AS "episodeId", e.title AS "episodeTitle"
        FROM links l
        INNER JOIN anime a ON a.mal_id = l.sequel_id
        LEFT JOIN episode e ON e.anime_id = a.mal_id AND e.number = 1
        WHERE NOT a.is_adult AND a.mal_id <> ${malId}
        ORDER BY a.aired_from ASC NULLS LAST, a.year ASC NULLS LAST, a.mal_id ASC
        LIMIT 1
      `)
      return rows[0] ?? null
    } catch (error) {
      throw dbError('[GET_ANIME_SEQUEL]', { malId }, error)
    }
  },
}
