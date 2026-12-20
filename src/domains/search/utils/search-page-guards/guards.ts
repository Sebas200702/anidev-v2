/**
 * Pure checks the search page route runs before it queries or renders.
 *
 * @module domains/search/utils/search-page-guards/guards
 */
import { SEARCH_QUERY_MIN_LENGTH } from '@search/constants'

/**
 * True when a free-text query is below the shared minimum; the page then
 * skips the database and shows the "type more" state. No query is fine
 * (catalog browse).
 */
export const isSearchQueryTooShort = (q: string | undefined): boolean =>
  !!q && q.length < SEARCH_QUERY_MIN_LENGTH

/**
 * True when `page` lies beyond the last page of `total` results (any page
 * after the first of an empty list). Page 1 always exists.
 */
export const isPastLastSearchPage = (
  page: number,
  total: number,
  pageSize: number
): boolean => page > Math.max(1, Math.ceil(total / pageSize))
