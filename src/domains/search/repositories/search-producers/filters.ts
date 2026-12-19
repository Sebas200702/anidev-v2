/**
 * Filters and sorts of the producer searches (advanced search).
 *
 * @module domains/search/repositories/search-producers/filters
 * @remarks Every value is a bound parameter; aliases are fixed identifiers
 * (`p` producer, `w` works, `n` name) shared by both search queries.
 */
import {
  SEARCH_MAGAZINE_ACTIVE_STATUSES,
  SEARCH_PRODUCER_DECADE_SPAN,
  SEARCH_PRODUCER_ESTABLISHED_YEAR_PATTERN,
} from '@search/constants'
import { sql, type SQL } from 'drizzle-orm'
import { producerRelevanceOrderSql } from './rank'
import type {
  MagazineSearchQuery,
  ProducerSearchQuery,
  StudioSearchQuery,
} from '@search/types/search-producers-repository-types'

/** Bound `IN (…)` list. */
const boundList = (values: readonly string[]): SQL =>
  sql`(${sql.join(
    values.map((value) => sql.param(value)),
    sql`, `
  )})`

/** The trimmed query, or `undefined` when blank (browse mode). */
export const searchTermOf = ({ query }: ProducerSearchQuery) =>
  query?.trim() || undefined

/** `AND ap.role IN (…)` of the requested roles; nothing when unscoped. */
export const studioRolesSql = ({ role }: StudioSearchQuery): SQL =>
  role?.length ? sql` AND ap.role IN ${boundList(role)}` : sql``

/** Founding year parsed from `producer.established` (`NULL` if none). */
const establishedYearSql = (): SQL =>
  sql`substring(p.established from ${SEARCH_PRODUCER_ESTABLISHED_YEAR_PATTERN})::int`

/** `bool_or` column of the `works` CTE: some manga still publishing. */
export const magazineActiveSql = (): SQL =>
  sql`bool_or(lower(status) IN ${boundList(SEARCH_MAGAZINE_ACTIVE_STATUSES)}) AS active`

/** `WHERE …` of the given conditions; nothing when there are none. */
const whereOf = (conditions: SQL[]): SQL => {
  if (!conditions.length) return sql``
  const and = sql` AND `
  return sql`WHERE ${sql.join(conditions, and)}`
}

const minTitlesSql = ({ minTitles }: ProducerSearchQuery): SQL[] =>
  minTitles ? [sql`w.works >= ${minTitles}`] : []

/** Final `WHERE` of the studios search (applies to page and count). */
export const studioWhereSql = (query: StudioSearchQuery): SQL => {
  const { decade } = query
  const conditions = minTitlesSql(query)
  if (decade != null) {
    const decadeEnd = decade + SEARCH_PRODUCER_DECADE_SPAN - 1
    conditions.push(
      sql`${establishedYearSql()} BETWEEN ${decade} AND ${decadeEnd}`
    )
  }
  return whereOf(conditions)
}

/** Final `WHERE` of the magazines search (applies to page and count). */
export const magazineWhereSql = (query: MagazineSearchQuery): SQL => {
  const conditions = minTitlesSql(query)
  if (query.active) conditions.push(sql`w.active`)
  return whereOf(conditions)
}

const titlesOrder = sql`w.works desc, p.mal_id asc`
const nameOrder = sql`lower(n.title) asc, p.mal_id asc`

/** Shared sorts; `relevance` needs a term, else it falls back to titles. */
const commonOrderSql = (query: ProducerSearchQuery, sort?: string): SQL => {
  if (sort === 'name') return nameOrder
  if (sort === 'titles' || !searchTermOf(query)) return titlesOrder
  return producerRelevanceOrderSql()
}

/** `ORDER BY` list of a studios page. */
export const studioOrderSql = (query: StudioSearchQuery): SQL =>
  query.sort === 'established'
    ? sql`${establishedYearSql()} desc nulls last, ${titlesOrder}`
    : commonOrderSql(query, query.sort)

/** `ORDER BY` list of a magazines page. */
export const magazineOrderSql = (query: MagazineSearchQuery): SQL =>
  commonOrderSql(query, query.sort)
