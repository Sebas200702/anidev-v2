/**
 * SQL of one person (staff) search page and of its total.
 *
 * @module domains/people/repositories/person-search/page-sql
 * @remarks
 * With a query the name match narrows the table (GIN `pg_trgm` on
 * `staff.name`) and metrics are counted per hit; without one (browse) every
 * person is listed and metrics come from the `person_stats` aggregate.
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

/** One page of card rows. */
export const personPageSql = ({
  page,
  limit,
  sort,
  ...filters
}: PersonSearchQuery): SQL => {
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
  const scope = searchScopeSql(filters)
  return sql`${scope.with}
    SELECT count(*)::int AS total FROM ${scope.from} WHERE ${scope.where}`
}
