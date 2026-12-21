/**
 * Constants of the composed search-URL parser.
 *
 * @module domains/search/utils/search-url/constants
 * @remarks
 * Kept beside the parser (not in `@search/constants`) because the table
 * points at the value parsers of this unit.
 */
import type { SearchParseResult } from './types'
import {
  parseDecade,
  parseMinCount,
  parsePage,
  parseScore,
  parseYear,
} from './values'

/** Result of any path the parser rejects. */
export const INVALID_SEARCH_PATH: SearchParseResult = { ok: false }

/** Number-valued keys, the state field each one fills and its parser. */
export const SEARCH_NUMBER_KEYS = {
  year: ['year', parseYear],
  from: ['yearFrom', parseYear],
  to: ['yearTo', parseYear],
  decade: ['decade', parseDecade],
  score: ['scoreMin', parseScore],
  min: ['min', parseMinCount],
  page: ['page', parsePage],
} as const
