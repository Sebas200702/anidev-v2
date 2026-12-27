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
import { HAS_LOGO_COLUMN_SQL } from './sql'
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
      ranked AS MATERIALIZED (${rankedTitlesSql(sql.raw('magazine_titles'), term)}),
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
 * publishing.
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
      matched AS (${namesCte})`
  const creditsScope = term
    ? sql`AND mp.producer_id IN (SELECT producer_id FROM matched)`
    : sql``
  return sql`
  WITH ${matched}
  works AS (
    SELECT mp.producer_id, count(DISTINCT m.mal_id)::int AS works,
      ${magazineActiveSql()}
    FROM manga_producer mp
    JOIN manga m ON m.mal_id = mp.manga_id
    WHERE ${safeMangaSql(alias('m'))}
      ${creditsScope}
    GROUP BY mp.producer_id
  )${term ? empty : sql`, ${browsed}`}
  SELECT ${select}
  FROM producer p
  JOIN matched n ON n.producer_id = p.mal_id
  ${term ? sql`JOIN ranked rk ON rk.producer_id = p.mal_id` : sql``}
  JOIN works w ON w.producer_id = p.mal_id
  ${magazineWhereSql(query)}
  ${tail}`
}

/**
 * One page of {@link magazinesQuerySql} with each magazine's linked manga of
 * most `members`, looked up only for the rows of the page.
 *
 * @param order - `ORDER BY` list of the page
 * @param paging - `LIMIT … OFFSET …`
 */
export const magazinesPageSql = (
  query: MagazineSearchQuery,
  order: SQL,
  paging: SQL
): SQL => sql`
  SELECT page."malId", page.name, page.works,
    tm.mal_id AS "topMangaId", tm.title AS "topMangaTitle", page."hasLogo"
  FROM (${magazinesQuerySql(
    query,
    sql`p.mal_id AS "malId", n.title AS name, w.works,
      ${HAS_LOGO_COLUMN_SQL}, row_number() OVER (ORDER BY ${order}) AS position`,
    sql`ORDER BY ${order} ${paging}`
  )}) page
  LEFT JOIN LATERAL (
    SELECT m.mal_id, m.title FROM manga_producer mp
    JOIN manga m ON m.mal_id = mp.manga_id
    WHERE mp.producer_id = page."malId" AND ${safeMangaSql(alias('m'))}
    ORDER BY m.members DESC NULLS LAST, m.mal_id LIMIT 1
  ) tm ON TRUE
  ORDER BY page.position`
