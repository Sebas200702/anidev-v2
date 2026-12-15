/**
 * Data access for the branches hanging off a franchise's main path.
 *
 * @module domains/anime/repositories/anime-timeline/repository
 */
import { db } from '@db/client'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import type { TimelineBranchRow, TimelineStoryEdge } from './types'

const BRANCH_ROW_LIMIT = 200

/**
 * Repository for side stories, spin-offs and alternatives of a chain.
 *
 * @remarks
 * **Tables:** `anime_relation`, `anime`.
 */
export const animeTimelineRepository = {
  /**
   * Loads titles one relation hop from any of `chainMalIds`.
   *
   * @param chainMalIds - Main-path titles (the anchors)
   * @returns One row per (title, anchor, relation) link, airing order
   *
   * @throws {InfraError} (`[GET_TIMELINE_BRANCHES]`)
   *
   * @remarks
   * `Side Story` and `Spin-off` are followed forward only (the reverse
   * link, "Parent Story", means the chain node is the side story).
   * `Alternative Version`/`Alternative Setting` are symmetric, so both
   * directions count. Dedupe, chain exclusion, kind mapping and the cap
   * belong to the mapper; the parental floor applies here.
   */
  async getBranches(
    chainMalIds: readonly number[]
  ): Promise<TimelineBranchRow[]> {
    if (chainMalIds.length === 0) return []
    const ids = sql.join(
      chainMalIds.map((id) => sql`${id}`),
      sql`, `
    )
    try {
      const { rows } = await db.execute<TimelineBranchRow>(sql`
        WITH links(anchor_id, branch_id, relation_type) AS (
          SELECT r.anime_id, r.related_anime_id, r.relation_type
          FROM anime_relation r
          WHERE r.anime_id IN (${ids})
            AND r.relation_type IN
              ('Side Story', 'Spin-off', 'Alternative Version', 'Alternative Setting')
          UNION
          SELECT r.related_anime_id, r.anime_id, r.relation_type
          FROM anime_relation r
          WHERE r.related_anime_id IN (${ids})
            AND r.relation_type IN ('Alternative Version', 'Alternative Setting')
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
          a.aired_from AS "airedFrom",
          a.members AS "members",
          l.anchor_id AS "anchorMalId",
          l.relation_type AS "relationType"
        FROM links l
        INNER JOIN anime a ON a.mal_id = l.branch_id
        WHERE ${safeAnimeFloor(sql`a.mal_id`, sql`a.rating`)}
        ORDER BY a.aired_from ASC NULLS LAST, a.year ASC NULLS LAST, a.mal_id ASC
        LIMIT ${BRANCH_ROW_LIMIT}
      `)
      return rows
    } catch (error) {
      throw dbError(
        '[GET_TIMELINE_BRANCHES]',
        { anchors: chainMalIds.length },
        error
      )
    }
  },
  /**
   * Loads the reciprocal Sequel/Prequel edges among `chainMalIds`.
   *
   * @param chainMalIds - Main-path titles
   * @returns `before -> after` edges (one SQL query)
   *
   * @throws {InfraError} (`[GET_TIMELINE_STORY_EDGES]`)
   *
   * @remarks
   * An edge counts only when A has `Sequel` B and B has `Prequel` A, which
   * drops one-sided junk links.
   */
  async getStoryEdges(
    chainMalIds: readonly number[]
  ): Promise<TimelineStoryEdge[]> {
    if (chainMalIds.length < 2) return []
    const ids = sql.join(
      chainMalIds.map((id) => sql`${id}`),
      sql`, `
    )
    try {
      const { rows } = await db.execute<TimelineStoryEdge>(sql`
        SELECT s.anime_id AS "fromMalId", s.related_anime_id AS "toMalId"
        FROM anime_relation s
        WHERE s.relation_type = 'Sequel'
          AND s.anime_id IN (${ids})
          AND s.related_anime_id IN (${ids})
          AND EXISTS (
            SELECT 1 FROM anime_relation p
            WHERE p.relation_type = 'Prequel'
              AND p.anime_id = s.related_anime_id
              AND p.related_anime_id = s.anime_id
          )
      `)
      return rows
    } catch (error) {
      throw dbError(
        '[GET_TIMELINE_STORY_EDGES]',
        { titles: chainMalIds.length },
        error
      )
    }
  },
}
