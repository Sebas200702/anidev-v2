/**
 * Types of the search result row mapper.
 *
 * @module domains/search/mappers/search-result-row/types
 */

/** One non-anime search hit, flattened for the row component. */
export interface SearchResultRow {
  /** Stable key, unique across catalogs. */
  key: string
  title: string
  /** One line of secondary facts, joined with " · ". */
  meta: string
  imageUrl?: string
}
