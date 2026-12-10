/**
 * Normalization of the producer search requests.
 *
 * @module domains/search/services/search-producers/helpers
 * @remarks Equivalent requests (blank query, roles in another order,
 * `active: false`, the default sort) collapse to one shape, so they share a
 * cache key ({@link stableStringify} keeps array order and drops `undefined`).
 */
import { ANIME_PRODUCER_ROLES } from '@anime/constants'
import type {
  MagazineSearchQuery,
  ProducerSearchQuery,
  StudioSearchQuery,
} from '@search/repositories/search-producers'

/** Drops `undefined` fields so the shape is minimal. */
const compactQuery = <Query extends object>(query: Query): Query =>
  Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined)
  ) as Query

/** Shared fields: trimmed query (blank → none), positive `minTitles`. */
const normalizeBase = ({
  query,
  page,
  limit,
  minTitles,
}: ProducerSearchQuery): ProducerSearchQuery => ({
  query: query?.trim() || undefined,
  page,
  limit,
  minTitles: minTitles && minTitles > 0 ? minTitles : undefined,
})

/** Sort, dropped when it is the default (`relevance`). */
const sortOf = <Sort extends string>(sort?: Sort) =>
  sort === 'relevance' ? undefined : sort

/**
 * Canonical studios request: roles deduplicated in
 * {@link ANIME_PRODUCER_ROLES} order (none = every role).
 */
export const normalizeStudioQuery = (
  query: StudioSearchQuery
): StudioSearchQuery => {
  const role = ANIME_PRODUCER_ROLES.filter((name) => query.role?.includes(name))
  return compactQuery({
    ...normalizeBase(query),
    role: role.length ? role : undefined,
    decade: query.decade,
    sort: sortOf(query.sort),
  })
}

/** Canonical magazines request (`active` only when `true`). */
export const normalizeMagazineQuery = (
  query: MagazineSearchQuery
): MagazineSearchQuery =>
  compactQuery({
    ...normalizeBase(query),
    active: query.active || undefined,
    sort: sortOf(query.sort),
  })
