/**
 * Query of the studios search (anime companies).
 *
 * @module domains/search/repositories/search-producers/studios-sql
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { alias, safeAnimeSql } from '@people/repositories/shared'
import { sql, type SQL } from 'drizzle-orm'
import { searchTermOf, studioRolesSql, studioWhereSql } from './filters'
import { rankedTitlesSql, titleHitsSql } from './rank'
import { animeCompanyTitlesSql } from './titles'
import type { StudioSearchQuery } from '@search/types/search-producers-repository-types'

const worksScope = sql`(SELECT producer_id FROM works)`

/**
 * Producers with ≥ 1 visible (non-adult) `anime_producer` credit (in the
 * requested roles) whose company titles contain the query (folded `LIKE`), or
 * every such producer when the query is blank (browse).
 *
 * @param query - Search request (term, roles, filters)
 * @param select - Select list (page columns or `count(*)`)
 * @param tail - `ORDER BY … LIMIT …` of a page
 *
 * @remarks
 * `works` = distinct credited anime, `role` = most frequent credit role
 * (ties by name), both within the role scope; `name` = company `Default`
 * title, else its first company title. Magazine titles never match nor name
 * the result. With a term, `rk` carries the best match tier / similarity of
 * the matching titles ({@link rankedTitlesSql}); browsing classifies only the
 * credited producers' titles. Filters ({@link studioWhereSql}) apply to the
 * page and the count alike.
 */
export const studiosQuerySql = (
  query: StudioSearchQuery,
  select: SQL,
  tail: SQL = sql``
): SQL => {
  const term = searchTermOf(query)
  const matched = term
    ? sql`titles AS (${animeCompanyTitlesSql(titleHitsSql(term))}),
      ranked AS (${rankedTitlesSql(sql.raw('titles'), term)}),`
    : sql``
  const browsed = term
    ? sql``
    : sql`titles AS (${animeCompanyTitlesSql(worksScope)}),`
  return sql`
  WITH ${matched}
  credits AS (
    SELECT ap.producer_id, ap.anime_id, ap.role FROM anime_producer ap
    JOIN anime a ON a.mal_id = ap.anime_id
    WHERE ${safeAnimeSql(alias('a'))}${studioRolesSql(query)}
      ${term ? sql`AND ap.producer_id IN (SELECT producer_id FROM ranked)` : sql``}
  ),
  works AS (
    SELECT producer_id, count(DISTINCT anime_id)::int AS works
    FROM credits GROUP BY producer_id
  ),
  roles AS (
    SELECT DISTINCT ON (producer_id) producer_id, role
    FROM (SELECT producer_id, role, count(*) AS total
      FROM credits GROUP BY producer_id, role) r
    ORDER BY producer_id, total DESC, role
  ),
  ${browsed}
  names AS (
    SELECT DISTINCT ON (producer_id) producer_id, title FROM titles
    ORDER BY producer_id, (type <> ${DEFAULT_PRODUCER_TITLE_TYPE}), id
  )
  SELECT ${select}
  FROM producer p
  JOIN works w ON w.producer_id = p.mal_id
  JOIN roles r ON r.producer_id = p.mal_id
  JOIN names n ON n.producer_id = p.mal_id
  ${term ? sql`JOIN ranked rk ON rk.producer_id = p.mal_id` : sql``}
  ${studioWhereSql(query)}
  ${tail}`
}
