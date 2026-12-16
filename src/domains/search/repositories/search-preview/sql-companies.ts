/**
 * Preview queries of the companies: anime studios and manga magazines.
 *
 * @module domains/search/repositories/search-preview/sql-companies
 * @remarks
 * Every value is a bound parameter; nothing is interpolated. A `producer` id
 * can name both an anime company and a manga magazine (see
 * `search-producers/titles.ts`), so each preview reads only its own credits:
 * studios their `anime_producer` works, magazines their `manga_producer` ones.
 */
import {
  alias,
  safeAnimeSql,
  safeMangaSql,
} from '@people/repositories/shared/sql'
import {
  SEARCH_PREVIEW_FINISHED_STATUSES,
  SEARCH_PREVIEW_HIATUS_STATUSES,
  SEARCH_PREVIEW_LIST_LIMIT,
  SEARCH_PREVIEW_PUBLISHING_STATUSES,
  SEARCH_PREVIEW_STUDIO_ROLE,
} from '@search/constants'
import { inArray, sql, type SQL } from 'drizzle-orm'
import { displayTitleSql, topWorksJsonSql } from './helpers'

const a = alias('a')
const m = alias('m')

/** `count(*)` of the credited manga whose lowercased status is in `values`. */
const statusCountSql = (values: readonly string[]): SQL => {
  const statusIn = inArray(sql`lower(status)`, [...values])
  return sql`(count(*) FILTER (WHERE ${statusIn}))::int`
}

/**
 * About text, founding date and the non-adult anime a company animated
 * (`role = studio`), most popular first.
 */
export const studioPreviewSql = (id: number): SQL => sql`
  WITH works AS (
    SELECT DISTINCT a.mal_id, ${displayTitleSql(a)} AS title, a.members
    FROM anime_producer ap JOIN anime a ON a.mal_id = ap.anime_id
    WHERE ap.producer_id = ${id} AND ap.role = ${SEARCH_PREVIEW_STUDIO_ROLE}
      AND ${safeAnimeSql(a)}
  )
  SELECT p.about, p.established,
    (SELECT count(*)::int FROM works) AS "studioWorks",
    ${topWorksJsonSql(sql`works`, SEARCH_PREVIEW_LIST_LIMIT)} AS "notableWorks"
  FROM producer p
  WHERE p.mal_id = ${id}`

/**
 * Non-adult serialized manga of a magazine: total, per-status counts, first
 * year and the most popular titles.
 */
export const magazinePreviewSql = (id: number): SQL => sql`
  WITH works AS (
    SELECT DISTINCT m.mal_id, ${displayTitleSql(m)} AS title, m.status,
      m.year, m.members
    FROM manga_producer mp JOIN manga m ON m.mal_id = mp.manga_id
    WHERE mp.producer_id = ${id} AND ${safeMangaSql(m)}
  )
  SELECT count(*)::int AS works,
    ${statusCountSql(SEARCH_PREVIEW_PUBLISHING_STATUSES)} AS publishing,
    ${statusCountSql(SEARCH_PREVIEW_FINISHED_STATUSES)} AS finished,
    ${statusCountSql(SEARCH_PREVIEW_HIATUS_STATUSES)} AS hiatus,
    min(year) FILTER (WHERE year > 0) AS "firstYear",
    ${topWorksJsonSql(sql`works`, SEARCH_PREVIEW_LIST_LIMIT)} AS "topManga"
  FROM works
  HAVING count(*) > 0`
