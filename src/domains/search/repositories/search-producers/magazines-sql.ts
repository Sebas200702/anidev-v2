/**
 * Query of the magazines search (manga magazines).
 *
 * @module domains/search/repositories/search-producers/magazines-sql
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { alias, safeMangaSql } from '@people/repositories/shared'
import { searchContainsSql } from '@lib/db/text-rank'
import { sql, type SQL } from 'drizzle-orm'
import { magazineActiveSql, magazineWhereSql, searchTermOf } from './filters'
import { rankedTitlesSql, titleHitsSql } from './rank'
import { magazineTitlesSql } from './titles'
import type { MagazineSearchQuery } from '@search/types/search-producers-repository-types'

const worksScope = sql`(SELECT producer_id FROM works)`

/** `DISTINCT ON` name per producer: `Default` first, then oldest. */
const namesSql = (where: SQL): SQL => sql`
  SELECT DISTINCT ON (producer_id) producer_id, title
  FROM magazine_titles mt ${where}
  ORDER BY producer_id, (type <> ${DEFAULT_PRODUCER_TITLE_TYPE}), id`

/** `magazine_titles`, `ranked` and `matched` CTEs of a term search. */
const matchedCtesSql = (term: string): SQL => {
  const titleLike = sql`WHERE ${searchContainsSql(sql.raw('mt.title'), term)}`
  return sql`magazine_titles AS (${magazineTitlesSql(titleHitsSql(term))}),
      ranked AS (${rankedTitlesSql(sql.raw('magazine_titles'), term)}),
      matched AS (${namesSql(titleLike)}),`
}

/**
 * Producers with ≥ 1 visible (non-adult) `manga_producer` credit whose
 * magazine titles contain the query (folded `LIKE`), or every such producer when
 * the query is blank (browse).
 *
 * @param query - Search request (term, filters)
 * @param select - Select list (page columns or `count(*)`)
 * @param tail - `ORDER BY … LIMIT …` of a page
 *
 * @remarks
 * `name` = the matching magazine title (any magazine title when browsing),
 * `works` = distinct linked manga, `active` = some linked manga is still
 * publishing, `top` = the linked manga with the most `members`.
 * Anime-company titles never match nor name the result. With a term, `rk`
 * carries the best match tier / similarity of the matching titles
 * ({@link rankedTitlesSql}). Filters ({@link magazineWhereSql}) apply to the
 * page and the count alike.
 */
export const magazinesQuerySql = (
  query: MagazineSearchQuery,
  select: SQL,
  tail: SQL = sql``
): SQL => {
  const term = searchTermOf(query)
  const matched = term ? matchedCtesSql(term) : sql``
  const empty = sql``
  const titlesCte = magazineTitlesSql(worksScope)
  const namesCte = namesSql(empty)
  const browsed = term
    ? empty
    : sql`magazine_titles AS (${titlesCte}),
      matched AS (${namesCte}),`
  const creditsScope = term
    ? sql`AND mp.producer_id IN (SELECT producer_id FROM matched)`
    : sql``
  return sql`
  WITH ${matched}
  credits AS (
    SELECT DISTINCT mp.producer_id, m.mal_id, m.title, m.members, m.status
    FROM manga_producer mp
    JOIN manga m ON m.mal_id = mp.manga_id
    WHERE ${safeMangaSql(alias('m'))}
      ${creditsScope}
  ),
  works AS (
    SELECT producer_id, count(*)::int AS works, ${magazineActiveSql()}
    FROM credits GROUP BY producer_id
  ),
  ${browsed}
  top AS (
    SELECT DISTINCT ON (producer_id) producer_id, mal_id, title FROM credits
    ORDER BY producer_id, members DESC NULLS LAST, mal_id
  )
  SELECT ${select}
  FROM producer p
  JOIN matched n ON n.producer_id = p.mal_id
  ${term ? sql`JOIN ranked rk ON rk.producer_id = p.mal_id` : sql``}
  JOIN works w ON w.producer_id = p.mal_id
  LEFT JOIN top tm ON tm.producer_id = p.mal_id
  ${magazineWhereSql(query)}
  ${tail}`
}
