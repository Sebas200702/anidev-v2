/**
 * Query of the magazines search (manga magazines).
 *
 * @module domains/search/repositories/search-producers/magazines-sql
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { alias, safeMangaSql } from '@people/repositories/shared'
import { sql, type SQL } from 'drizzle-orm'
import { magazineActiveSql, magazineWhereSql, searchTermOf } from './filters'
import { magazineHitsSql, rankedTitlesSql } from './rank'
import { hasMagazineLogoSql } from './sql'
import { magazineTitlesAmongSql, magazineTitlesSql } from './titles'
import type { MagazineSearchQuery } from '@search/types/search-producers-repository-types'

const worksScope = sql`(SELECT producer_id FROM works)`

/** `DISTINCT ON` name per producer: `Default` first, then oldest. */
const namesSql = sql`
  SELECT DISTINCT ON (producer_id) producer_id, title
  FROM magazine_titles
  ORDER BY producer_id, (type <> ${DEFAULT_PRODUCER_TITLE_TYPE}), id`

/** `ranked` keeps who matched; `matched` names them, whichever title did. */
const matchedCtesSql = (term: string): SQL =>
  sql`hits AS MATERIALIZED (${magazineHitsSql(term)}),
      magazine_titles AS (${magazineTitlesAmongSql(sql`SELECT producer_id FROM hits`)}),
      ranked AS MATERIALIZED (${rankedTitlesSql(sql.raw('magazine_titles'), term)}),
      matched AS (${namesSql}),`

export const magazinesQuerySql = (
  query: MagazineSearchQuery,
  select: SQL,
  tail: SQL = sql``
): SQL => {
  const term = searchTermOf(query)
  const matched = term ? matchedCtesSql(term) : sql``
  const empty = sql``
  const titlesCte = magazineTitlesSql(worksScope)
  const browsed = term
    ? empty
    : sql`magazine_titles AS (${titlesCte}),
      matched AS (${namesSql})`
  const creditsScope = term
    ? sql`AND mp.producer_id = ANY(ARRAY(SELECT producer_id FROM ranked))`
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
  SELECT page."malId", page.name, page.works, page.total,
    tm.mal_id AS "topMangaId", tm.title AS "topMangaTitle",
    ${hasMagazineLogoSql(sql`page."malId"`)}
  FROM (${magazinesQuerySql(
    query,
    sql`p.mal_id AS "malId", n.title AS name, w.works,
      count(*) OVER ()::int AS total,
      row_number() OVER (ORDER BY ${order}) AS position`,
    sql`ORDER BY ${order} ${paging}`
  )}) page
  LEFT JOIN LATERAL (
    SELECT m.mal_id, m.title FROM manga_producer mp
    JOIN manga m ON m.mal_id = mp.manga_id
    WHERE mp.producer_id = page."malId" AND ${safeMangaSql(alias('m'))}
    ORDER BY m.members DESC NULLS LAST, m.mal_id LIMIT 1
  ) tm ON TRUE
  ORDER BY page.position`
