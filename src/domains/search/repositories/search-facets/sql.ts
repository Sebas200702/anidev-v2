/**
 * SQL builders of the search facets repository.
 *
 * @module domains/search/repositories/search-facets/sql
 */
import { mangaDemographicLinksSql } from '@manga/repositories/shared'
import {
  animeCompanyTitlesSql,
  magazineTitlesSql,
} from '@search/repositories/search-producers'
import { type SQL, sql } from 'drizzle-orm'

/**
 * One name per producer of `scope`: anime-company titles for studios,
 * magazine titles for magazines; `Default` first, then the oldest title.
 */
export const producerNamesSql = (
  scope: SQL,
  kind: 'studio' | 'magazine'
): SQL => {
  const titles =
    kind === 'studio' ? animeCompanyTitlesSql(scope) : magazineTitlesSql(scope)
  return sql`SELECT DISTINCT ON (producer_id) producer_id, title
          FROM (${titles}) names
          ORDER BY producer_id, (type = 'Default') DESC, id`
}

/** Anime genres by title count, the `excluded` names left out. */
export const popularGenresSql = (
  limit: number,
  excluded: readonly string[]
): SQL => {
  const skip = excluded.length
    ? sql`WHERE g.name NOT IN (${sql.join(
        excluded.map((name) => sql`${name}`),
        sql`, `
      )})`
    : sql``
  return sql`SELECT g.name, count(*) AS count
          FROM anime_genre ag JOIN genre g ON g.mal_id = ag.genre_id
          ${skip}
          GROUP BY g.name ORDER BY count(*) DESC, g.name LIMIT ${limit}`
}

/**
 * Title count of every format, status, genre and demographic of one
 * catalog, as `(f, v, n)` rows.
 */
export const titleFacetCountsSql = (
  catalog: 'anime' | 'manga',
  malIds?: readonly number[]
): SQL => {
  const table = sql.raw(catalog)
  const genres = sql.raw(`${catalog}_genre`)
  const id = sql.raw(`${catalog}_id`)
  // Image search (S27): only the safe candidates of one anime result count.
  const inCandidates = (column: SQL): SQL | undefined =>
    malIds?.length
      ? sql`${column} IN (SELECT mal_id FROM anime WHERE mal_id IN (${sql.join(
          malIds.map((malId) => sql`${malId}`),
          sql`, `
        )}) AND NOT is_adult)`
      : undefined
  const and = (column: SQL): SQL => {
    const filter = inCandidates(column)
    return filter ? sql` AND ${filter}` : sql``
  }
  const where = (column: SQL): SQL => {
    const filter = inCandidates(column)
    return filter ? sql` WHERE ${filter}` : sql``
  }
  // Manga reader groups also live in its genres; anime keeps its links.
  const demographicCounts =
    catalog === 'manga'
      ? sql`SELECT 'demo', x.name, count(*)
            FROM (${mangaDemographicLinksSql(
              (name) => sql`${name} IN (SELECT name FROM demographic)`
            )}) x${where(sql`x.manga_id`)} GROUP BY x.name`
      : sql`SELECT 'demo', d.name, count(DISTINCT x.${id})
            FROM anime_demographic x JOIN demographic d
            ON d.mal_id = x.demographic_id${where(sql`x.${id}`)} GROUP BY d.name`
  return sql`SELECT 'format' AS f, type AS v, count(*) AS n FROM ${table}
            WHERE type IS NOT NULL${and(sql`mal_id`)} GROUP BY type
          UNION ALL SELECT 'status', status, count(*) FROM ${table}
            WHERE status IS NOT NULL${and(sql`mal_id`)} GROUP BY status
          UNION ALL SELECT 'genre', g.name, count(DISTINCT x.${id})
            FROM ${genres} x JOIN genre g ON g.mal_id = x.genre_id${where(sql`x.${id}`)} GROUP BY g.name
          UNION ALL ${demographicCounts}`
}
