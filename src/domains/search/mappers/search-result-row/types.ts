/**
 * Types of the non-anime search result rows.
 *
 * @module domains/search/mappers/search-result-row/types
 */
import type { QuickSearchRow } from '@search/utils/search-rows'

/**
 * One non-anime search hit: the quick-search row (same facts as the modal)
 * with a stable key and only the links that lead somewhere new.
 */
export interface SearchResultRow extends Omit<QuickSearchRow, 'href'> {
  /** Stable key, unique across catalogs. */
  key: string
  /** Page the hit opens; absent when it would only search its own catalog. */
  href?: string
  /** `meta` split for the song row's two-line column; else `meta` is one line. */
  metaLines?: readonly string[]
  /** Round thumbnail (people). */
  isRound?: boolean
}
