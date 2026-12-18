/**
 * Set-based franchise walk over `anime_relation` (S19), shared by the
 * grouping of matched ids and the member lookup of the LLM resolution (S23).
 *
 * @module domains/search/repositories/anime-franchise/walk
 */
import { db } from '@db/client'
import { logger } from '@utils/logger-util'
import { sql } from 'drizzle-orm'
import {
  FRANCHISE_EXPANDING_TYPES,
  FRANCHISE_MAX_DEPTH,
  FRANCHISE_RELATION_TYPES,
} from './components'
import type { FranchiseEdge } from './types'

/**
 * Row cap of the walk query. A franchise graph reachable from a handful of
 * seeds is far smaller; hitting it means a runaway graph, so the caller
 * degrades instead of loading it all.
 */
export const FRANCHISE_MAX_ROWS = 5000

interface WalkRow extends Record<string, unknown> {
  a: number
  b: number | null
}

/** Non-adult anime reached from the seeds and the relations among them. */
export type FranchiseWalk = { nodes: number[]; edges: FranchiseEdge[] }

/**
 * One query seeded with `malIds`; adult or unknown seeds are absent from the
 * result. Leaf rule: a reached anime whose type is not TV / Movie / OVA / ONA
 * (see {@link FRANCHISE_EXPANDING_TYPES}) is kept but not expanded, so a
 * crossover special does not bridge franchises; seeds always expand.
 *
 * @throws {Error} When the walk exceeds {@link FRANCHISE_MAX_ROWS} rows
 */
export async function walkFranchise(malIds: number[]): Promise<FranchiseWalk> {
  const types = sql.join(
    FRANCHISE_RELATION_TYPES.map((t) => sql`${t}`),
    sql`, `
  )
  const expanding = sql.join(
    FRANCHISE_EXPANDING_TYPES.map((t) => sql`${t}`),
    sql`, `
  )
  const ids = sql.join(
    malIds.map((id) => sql`${id}`),
    sql`, `
  )
  const { rows } = await db.execute<WalkRow>(sql`
      WITH RECURSIVE walk(node, depth) AS (
        SELECT a.mal_id, 0
        FROM anime a
        WHERE a.mal_id IN (${ids}) AND NOT a.is_adult
        UNION
        SELECT n.mal_id, w.depth + 1
        FROM walk w
        JOIN anime wa ON wa.mal_id = w.node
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
          AND (w.depth = 0
            OR lower(trim(coalesce(wa.type, ''))) IN (${expanding}))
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
  return {
    nodes: rows.filter((r) => r.b === null).map((r) => Number(r.a)),
    edges: rows
      .filter((r) => r.b !== null)
      .map((r): FranchiseEdge => [Number(r.a), Number(r.b)]),
  }
}
