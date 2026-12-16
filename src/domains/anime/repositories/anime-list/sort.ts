/**
 * ORDER BY builder for paginated anime list queries.
 *
 * @module domains/anime/repositories/anime-list/sort
 * @remarks
 * Maps the whitelisted `sort`/`order` filters to Drizzle order fragments and
 * always appends `anime.malId` as a unique secondary key so `LIMIT`/`OFFSET`
 * pages are deterministic. Never interpolates raw input into SQL.
 */
import { anime } from '@db/schemas/anime'
import {
  RELEVANCE_LENGTH_ALIAS,
  RELEVANCE_RANK_ALIAS,
  RELEVANCE_TIER_ALIAS,
} from '@anime/constants'
import type { AnimeSortField } from '@anime/schemas/anime-list-schema'
import { relevanceOrderSql } from '@lib/db/text-rank'
import { asc, sql, type SQL } from 'drizzle-orm'

/** Primary-sort column per non-relevance whitelisted field. */
const sortColumn = {
  score: anime.score,
  year: anime.year,
  title: anime.title,
  popularity: anime.members,
} satisfies Record<Exclude<AnimeSortField, 'relevance'>, unknown>

/**
 * Builds the ORDER BY fragments (primary field + `malId` tiebreaker).
 *
 * @param filters - `sort` (default `score`), `order` (default `desc`), and
 *   `query` (required by `relevance`, which is validated at the request edge)
 * @returns Ordered Drizzle `SQL` fragments for `.orderBy(...)`
 *
 * @remarks
 * The primary field is always `NULLS LAST`, so rows missing the sorted value
 * (e.g. unscored anime) trail the list instead of leading it.
 * `relevance` (always closest-first, ignoring `order`) ranks by the best
 * match tier across the titles, then `members`, trigram similarity and title
 * length ({@link relevanceOrderSql}); it orders by the select-list aliases
 * of `relevanceColumns`, which `SELECT DISTINCT` requires.
 */
export const buildAnimeListSort = ({
  sort = 'score',
  order = 'desc',
  query,
}: {
  sort?: AnimeSortField
  order?: 'asc' | 'desc'
  query?: string
}): SQL[] => {
  if (sort === 'relevance' && query?.trim()) {
    return relevanceOrderSql({
      tier: sql`${sql.identifier(RELEVANCE_TIER_ALIAS)}`,
      popularity: sql`${anime.members}`,
      similarity: sql`${sql.identifier(RELEVANCE_RANK_ALIAS)}`,
      length: sql`${sql.identifier(RELEVANCE_LENGTH_ALIAS)}`,
      id: sql`${anime.malId}`,
    })
  }

  const field = sort === 'relevance' ? 'score' : sort
  const column = sortColumn[field]
  // Postgres sorts NULL first under DESC, which would lead the default
  // (score desc) list with unscored titles; pin them last in both directions.
  const primary =
    order === 'asc'
      ? sql`${column} asc nulls last`
      : sql`${column} desc nulls last`

  // Equal scores follow the MAL rank the cards show (#5 before #6).
  const tiebreak = field === 'score' ? [sql`${anime.rank} asc nulls last`] : []

  return [primary, ...tiebreak, asc(anime.malId)]
}
