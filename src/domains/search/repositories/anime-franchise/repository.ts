/**
 * Franchise grouping of matched anime (S19): one set-based reachability walk
 * over `anime_relation` seeded with the matched ids (distinct nodes, shared
 * by all seeds); components are split in code.
 *
 * @module domains/search/repositories/anime-franchise/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { logger } from '@utils/logger-util'
import { sql } from 'drizzle-orm'
import {
  FRANCHISE_MAX_DEPTH,
  FRANCHISE_RELATION_TYPES,
  seedLinks,
  toComponents,
} from './components'
import type { FranchiseEdge } from './types'

/**
 * Row cap of the walk query. A franchise graph reachable from a handful of
 * seeds is far smaller; hitting it means a runaway graph, so the caller
 * degrades (one group per anime) instead of loading it all.
 */
export const FRANCHISE_MAX_ROWS = 5000

interface WalkRow extends Record<string, unknown> {
  a: number
  b: number | null
}

/** Repository for franchise grouping of anime ids. */
export const animeFranchiseRepository = {
  /**
   * Groups `malIds` into franchises: two ids share a group when franchise
   * relations (either direction, at most {@link FRANCHISE_MAX_DEPTH} hops,
   * through non-adult anime only) connect them. Adult or unknown ids are
   * dropped from the result. One query, seeded only with `malIds`; per-seed reachability is
   * resolved in code over the walked edges, so hop counts are per seed.
   *
   * @returns Components of ids, sorted (ids inside, then by smallest id)
   * @throws {InfraError} On database failure or when the walk exceeds
   * {@link FRANCHISE_MAX_ROWS} rows (operation `ANIME_FRANCHISE_GROUPS`); the
   * caller then degrades to one group per anime
   */
  async groupByFranchise(malIds: number[]): Promise<number[][]> {
    if (malIds.length === 0) return []
    const types = sql.join(
      FRANCHISE_RELATION_TYPES.map((t) => sql`${t}`),
      sql`, `
    )
    const ids = sql.join(
      malIds.map((id) => sql`${id}`),
      sql`, `
    )
    try {
      const { rows } = await db.execute<WalkRow>(sql`
        WITH RECURSIVE walk(node, depth) AS (
          SELECT a.mal_id, 0
          FROM anime a
          WHERE a.mal_id IN (${ids}) AND NOT a.is_adult
          UNION
          SELECT n.mal_id, w.depth + 1
          FROM walk w
          CROSS JOIN LATERAL (
            SELECT r.related_anime_id AS next_id FROM anime_relation r
              WHERE r.anime_id = w.node AND r.relation_type IN (${types})
            UNION
            SELECT r.anime_id FROM anime_relation r
              WHERE r.related_anime_id = w.node
                AND r.relation_type IN (${types})
          ) e
          JOIN anime n ON n.mal_id = e.next_id AND NOT n.is_adult
          WHERE w.depth < ${FRANCHISE_MAX_DEPTH}
        ), reach AS (SELECT DISTINCT node FROM walk)
        SELECT node AS a, NULL::int AS b FROM reach
        UNION ALL
        SELECT r.anime_id, r.related_anime_id FROM anime_relation r
        WHERE r.relation_type IN (${types})
          AND r.anime_id IN (SELECT node FROM reach)
          AND r.related_anime_id IN (SELECT node FROM reach)
        LIMIT ${FRANCHISE_MAX_ROWS + 1}`)
      if (rows.length > FRANCHISE_MAX_ROWS) {
        logger.warn(
          { seeds: malIds.length, limit: FRANCHISE_MAX_ROWS },
          'Franchise walk hit the row cap; degrading'
        )
        throw new Error('Franchise walk exceeded the row cap')
      }
      const nodes = rows.filter((r) => r.b === null).map((r) => Number(r.a))
      const edges = rows
        .filter((r) => r.b !== null)
        .map((r): FranchiseEdge => [Number(r.a), Number(r.b)])
      return toComponents(seedLinks(malIds, nodes, edges, FRANCHISE_MAX_DEPTH))
    } catch (error) {
      throw dbError('ANIME_FRANCHISE_GROUPS', undefined, error)
    }
  },
}
