/**
 * Constants of the search result rows.
 *
 * @module domains/search/utils/search-rows/constants
 */
import type { QuickSearchType } from './types'

/** Catalogs the full search page serves (every one since the advanced page). */
export const QUICK_SEARCH_PAGE_TYPES: readonly QuickSearchType[] = [
  'anime',
  'manga',
  'music',
  'characters',
  'artists',
  'staff',
  'studios',
  'magazines',
]

/** Cast role shown when the catalog has none for a character. */
export const UNKNOWN_CHARACTER_ROLE = 'Unknown'
