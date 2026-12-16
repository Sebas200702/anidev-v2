/**
 * Franchise grouping of matched anime (S19): one bounded recursive query over
 * `anime_relation` seeded with the matched ids.
 *
 * @module domains/search/repositories/anime-franchise/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import {
  FRANCHISE_MAX_DEPTH,
  FRANCHISE_RELATION_TYPES,
  toComponents,
} from './components'

interface LinkRow extends Record<string, unknown> {
  seed: number
  reached: number
}

/** Repository for franchise grouping of anime ids. */
export const animeFranchiseRepository = {
  /**
   * Groups `malIds` into franchises: two ids share a group when franchise
   * relations (either direction, at most {@link FRANCHISE_MAX_DEPTH} hops,
   * through non-adult anime only) connect them. Adult or unknown ids are
   * dropped from the result. One query, seeded only with `malIds`.
   *
   * @returns Components of ids, sorted (ids inside, then by smallest id)
   * @throws {InfraError} On database failure (operation `ANIME_FRANCHISE_GROUPS`)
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
      const { rows } = await db.execute<LinkRow>(sql`
        WITH RECURSIVE walk(seed, node, depth) AS (
          SELECT a.mal_id, a.mal_id, 0
          FROM anime a
          WHERE a.mal_id IN (${ids}) AND NOT a.is_adult
          UNION
          SELECT w.seed, n.mal_id, w.depth + 1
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
        )
        SELECT DISTINCT seed, node AS reached
        FROM walk
        WHERE node IN (${ids})`)
      return toComponents(
        rows.map((r) => ({
          seed: Number(r.seed),
          reached: Number(r.reached),
        }))
      )
    } catch (error) {
      throw dbError('ANIME_FRANCHISE_GROUPS', undefined, error)
    }
  },
}
