/**
 * SQL of one person (staff) search page and of its total.
 *
 * @module domains/people/repositories/person-search/page-sql
 * @remarks
 * With a query the name match narrows the table (GIN `pg_trgm` on
 * `staff.name`) and metrics are counted per hit; without one (browse) every
 * person is listed and metrics come from the `person_stats` aggregate. The
 * first pages of the unfiltered popularity order count only the rows that can
 * reach them ({@link topPageSql}).
 */
import { staff } from '@db/schemas/staff'
import type {
  PeopleSearchSort,
  PersonSearchFilters,
  PersonSearchQuery,
} from '@people/types'
import { sql, type SQL } from 'drizzle-orm'
import {
  type PersonMetrics,
  personFiltersSql,
  personStatsCteSql,
  personStatsJoinSql,
  popularitySql,
  rowMetrics,
  statsMetrics,
} from './filters'
import { personNameMatchSql, personSearchOrderSql } from './helpers'

/** `WITH` / `FROM … JOIN` / `WHERE` shared by the page and its count. */
const searchScopeSql = (filters: PersonSearchFilters) => {
  const { query } = filters
  const metrics = query ? rowMetrics : statsMetrics
  const match = query ? personNameMatchSql(query) : sql`TRUE`
  return {
    metrics,
    with: query ? sql`` : sql`WITH ${personStatsCteSql}`,
    from: query ? sql`${staff}` : sql`${staff} ${personStatsJoinSql}`,
    where: sql`${match} AND ${personFiltersSql(filters, metrics)}`,
  }
}

/** Most favorited, then most credited; ties by id. */
const popularityOrderSql = (metrics: PersonMetrics): SQL =>
  sql`${staff.favorites} DESC NULLS LAST,
    ${popularitySql(metrics)} DESC, ${staff.malId}`

/**
 * ORDER BY body: `relevance` with a query is the match ranking
 * ({@link personSearchOrderSql}); without one it is popularity.
 */
const orderSql = (
  query: string | undefined,
  sort: PeopleSearchSort | undefined,
  metrics: PersonMetrics
): SQL => {
  if (sort === 'name') return sql`${staff.name}, ${staff.malId}`
  if (query && sort !== 'favorites')
    return sql.join(personSearchOrderSql(query), sql`, `)
  return popularityOrderSql(metrics)
}

/** Deepest row the {@link topPageSql} shortcut serves. */
const TOP_PAGE_MAX_ROWS = 5000

/**
 * Unfiltered popularity page: favorites lead the order, so only people at or
 * above the favorites of the page's last row can be on it, and only those get
 * their credits counted. A `NULL` cutoff keeps everybody.
 */
const topPageSql = (limit: number, offset: number): SQL =>
  sql`WITH cutoff AS (SELECT (SELECT ${staff.favorites} FROM ${staff}
      ORDER BY ${staff.favorites} DESC NULLS LAST
      OFFSET ${offset + limit - 1} LIMIT 1) AS favorites)
    SELECT ${staff.malId} AS "malId", ${staff.name} AS name,
      ${staff.favorites} AS favorites
    FROM ${staff} CROSS JOIN cutoff
    WHERE cutoff.favorites IS NULL OR ${staff.favorites} >= cutoff.favorites
    ORDER BY ${popularityOrderSql(rowMetrics)}
    LIMIT ${limit} OFFSET ${offset}`

/** Whether nothing narrows the list (no query, kind, language or decade). */
const isUnfiltered = ({
  query,
  kind,
  language,
  decade,
}: PersonSearchFilters): boolean =>
  !query && !kind && !language?.length && decade == null

/** One page of card rows. */
export const personPageSql = ({
  page,
  limit,
  sort,
  ...filters
}: PersonSearchQuery): SQL => {
  const isTop = sort !== 'name' && page * limit <= TOP_PAGE_MAX_ROWS
  if (isTop && isUnfiltered(filters))
    return topPageSql(limit, (page - 1) * limit)
  const scope = searchScopeSql(filters)
  return sql`${scope.with}
    SELECT ${staff.malId} AS "malId", ${staff.name} AS name,
      ${staff.favorites} AS favorites
    FROM ${scope.from}
    WHERE ${scope.where}
    ORDER BY ${orderSql(filters.query, sort, scope.metrics)}
    LIMIT ${limit} OFFSET ${(page - 1) * limit}`
}

/** Total of the search, with the same filters as the page. */
export const personCountSql = (filters: PersonSearchFilters): SQL => {
  if (isUnfiltered(filters))
    return sql`SELECT count(*)::int AS total FROM ${staff}`
  const scope = searchScopeSql(filters)
  return sql`${scope.with}
    SELECT count(*)::int AS total FROM ${scope.from} WHERE ${scope.where}`
}
