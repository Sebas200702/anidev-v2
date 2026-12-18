/**
 * Data access for the direct sequel of a manga.
 *
 * @module domains/manga/repositories/manga-sequel/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'

/** The title a sequel link points at. */
export type MangaSequelRow = {
  malId: number
  title: string
}

/**
 * Repository for the title that continues a manga.
 *
 * @remarks
 * **Tables:** `manga_relation`, `manga`.
 */
export const mangaSequelRepository = {
  /**
   * Loads the title one `Sequel` hop after `malId`.
   *
   * @param malId - MyAnimeList id of the manga that ended
   * @returns The earliest published sequel, or `null` when there is none
   * @throws {InfraError} (`[GET_MANGA_SEQUEL]`)
   *
   * @remarks
   * A link may be stored on one side only, so a `Prequel` row pointing back
   * at `malId` counts too. Adult titles never come back.
   */
  async getDirectSequel(malId: number): Promise<MangaSequelRow | null> {
    try {
      const { rows } = await db.execute<MangaSequelRow>(sql`
        WITH links(sequel_id) AS (
          SELECT r.related_manga_id FROM manga_relation r
          WHERE r.manga_id = ${malId} AND r.relation_type = 'Sequel'
          UNION
          SELECT r.manga_id FROM manga_relation r
          WHERE r.related_manga_id = ${malId} AND r.relation_type = 'Prequel'
        )
        SELECT m.mal_id AS "malId", m.title AS "title"
        FROM links l
        INNER JOIN manga m ON m.mal_id = l.sequel_id
        WHERE NOT m.is_adult AND m.mal_id <> ${malId}
        ORDER BY m.published_from ASC NULLS LAST, m.year ASC NULLS LAST, m.mal_id ASC
        LIMIT 1
      `)
      return rows[0] ?? null
    } catch (error) {
      throw dbError('[GET_MANGA_SEQUEL]', { malId }, error)
    }
  },
}
