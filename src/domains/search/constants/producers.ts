/**
 * Studios and magazines search constants.
 *
 * @module domains/search/constants/producers
 */
import { SEARCH_PREVIEW_PUBLISHING_STATUSES } from './cards'

/**
 * `sort` values of the studios search. `relevance` ranks the closest title
 * first when a query is given and falls back to `titles` when browsing.
 */
export const SEARCH_STUDIO_SORTS = [
  'relevance',
  'titles',
  'name',
  'established',
] as const

/** `sort` values of the magazines search (`relevance` as for studios). */
export const SEARCH_MAGAZINE_SORTS = ['relevance', 'titles', 'name'] as const

/**
 * Regex (`substring … from`) extracting the founding year from the free-text
 * `producer.established` (`2011`, `Jun 14, 2011`; `Unknown` yields `NULL`).
 */
export const SEARCH_PRODUCER_ESTABLISHED_YEAR_PATTERN = '[0-9]{4}'

/** Years spanned by a `decade` filter (`1990` → 1990–1999). */
export const SEARCH_PRODUCER_DECADE_SPAN = 10

/**
 * Statuses (lowercased) that make a magazine `active`: at least one of its
 * manga is still publishing.
 */
export const SEARCH_MAGAZINE_ACTIVE_STATUSES =
  SEARCH_PREVIEW_PUBLISHING_STATUSES
