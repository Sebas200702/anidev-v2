/**
 * Data access for a franchise's watch order.
 *
 * @module domains/anime/repositories/anime-watch-order/repository
 */
import { db } from '@db/client'
import { WATCH_ORDER_MAX_ENTRIES } from '@anime/constants'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import type { WatchOrderRow } from './types'

/**
 * Repository for the sequel/prequel chain an anime belongs to.
 *
 * @remarks
 * **Tables:** `anime_relation` (walked recursively), `anime`.
 */
export const animeWatchOrderRepository = {
  /**
   * Loads every title reachable from `malId` through `Sequel`/`Prequel`
   * links, in airing order.
   *
   * @param malId - Any title of the franchise
   * @returns The chain, `malId` included, oldest premiere first
   *
   * @throws {InfraError} (`[GET_SEQUEL_CHAIN]`)
   *
   * @remarks
   * A recursive CTE follows the links in both directions (a relation may be
   * stored only on one side); `UNION` drops titles already visited, so
   * cycles end the walk. Only sequel/prequel links are followed: side
   * stories, spin-offs and recaps would pull in neighbouring franchises.
   * Order: air date, then year, then MAL id (undated last). The parental
   * floor applies, and the result is capped at
   * {@link WATCH_ORDER_MAX_ENTRIES}.
   */
  async getSequelChain(malId: number): Promise<WatchOrderRow[]> {
    try {
      const { rows } = await db.execute<WatchOrderRow>(sql`
        WITH RECURSIVE chain(mal_id) AS (
          SELECT ${malId}::integer
          UNION
          SELECT CASE
              WHEN r.anime_id = chain.mal_id THEN r.related_anime_id
              ELSE r.anime_id
            END
          FROM chain
          INNER JOIN anime_relation r
            ON r.anime_id = chain.mal_id OR r.related_anime_id = chain.mal_id
          WHERE r.relation_type IN ('Sequel', 'Prequel')
        )
        SELECT
          a.mal_id AS "malId",
          a.title AS "title",
          a.title_english AS "titleEnglish",
          a.type AS "type",
          a.episodes AS "episodes",
          a.status AS "status",
          a.year AS "year",
          a.season AS "season",
          a.aired_from AS "airedFrom"
        FROM chain
        INNER JOIN anime a ON a.mal_id = chain.mal_id
        WHERE ${safeAnimeFloor(sql`a.mal_id`, sql`a.rating`)}
        ORDER BY a.aired_from ASC NULLS LAST, a.year ASC NULLS LAST, a.mal_id ASC
        LIMIT ${WATCH_ORDER_MAX_ENTRIES}
      `)
      return rows
    } catch (error) {
      throw dbError('[GET_SEQUEL_CHAIN]', { malId }, error)
    }
  },
}
