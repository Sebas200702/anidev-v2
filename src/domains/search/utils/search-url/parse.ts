/**
 * Parser for the segments of a composed search URL.
 *
 * @module domains/search/utils/search-url/parse
 */
import {
  SEARCH_CLOSED_FACETS,
  SEARCH_KEYS_BY_TYPE,
  SEARCH_PAGE_TYPES,
  SEARCH_SEASONS,
  SEARCH_SORTS_BY_TYPE,
  SEARCH_URL_KEYS,
} from '@search/constants'
import type {
  SearchParseResult,
  SearchSlugFacet,
  SearchType,
  SearchUrlKey,
  SearchUrlState,
} from './types'
import {
  isOneOf,
  parseDecade,
  parseFacet,
  parseIds,
  parseMinCount,
  parsePage,
  parseQuery,
  parseScore,
  splitSegment,
  parseYear,
} from './values'

const INVALID: SearchParseResult = { ok: false }

const SLUG_FACETS: readonly SearchSlugFacet[] = [
  'genre',
  'status',
  'format',
  'demo',
  'role',
  'kind',
  'lang',
  'listen',
]

/** Number-valued keys and the state field each one fills. */
const NUMBER_KEYS = {
  year: ['year', parseYear],
  decade: ['decade', parseDecade],
  score: ['scoreMin', parseScore],
  min: ['min', parseMinCount],
  page: ['page', parsePage],
} as const

/** A slug facet, checked against the type's closed vocabulary if any. */
const applySlugFacet = (
  state: SearchUrlState,
  key: SearchSlugFacet,
  value: string
): boolean => {
  const facet = parseFacet(value)
  if (!facet) return false
  const allowed = SEARCH_CLOSED_FACETS[state.type]?.[key]
  if (allowed && !facet.every((slug) => allowed.includes(slug))) return false
  state[key] = facet
  return true
}

/** Applies one validated `key-value` pair to `state`; false when invalid. */
const applySegment = (
  state: SearchUrlState,
  key: SearchUrlKey,
  value: string
): boolean => {
  if (isOneOf(SLUG_FACETS, key)) return applySlugFacet(state, key, value)
  if (key === 'producer' || key === 'magazine') {
    const ids = parseIds(value)
    if (!ids) return false
    state[key] = ids
    return true
  }
  if (key === 'q') {
    const q = parseQuery(value)
    if (q === null) return false
    state.q = q
    return true
  }
  if (key === 'season') {
    if (!isOneOf(SEARCH_SEASONS, value)) return false
    state.season = value
    return true
  }
  if (key === 'sort') {
    if (!SEARCH_SORTS_BY_TYPE[state.type].includes(value)) return false
    state.sort = value
    return true
  }
  const [field, parse] = NUMBER_KEYS[key]
  const number = parse(value)
  if (number === null) return false
  state[field] = number
  return true
}

/**
 * Parses the segments that follow `/search` (`['anime', 'q-berserk', …]`).
 *
 * @remarks
 * Order-insensitive and lenient about spelling (the caller redirects to the
 * canonical path), strict about meaning: unknown keys, keys the type does
 * not filter on ({@link SEARCH_KEYS_BY_TYPE}), duplicates, empty or
 * out-of-range values, values outside a closed vocabulary
 * ({@link SEARCH_CLOSED_FACETS}), sorts the type lacks and `sort-relevance`
 * without a query are all invalid. Any catalog may be browsed without a
 * query; `all` requires one at the route.
 */
export const parseSearchPath = (
  segments: readonly string[]
): SearchParseResult => {
  const [type, ...rest] = segments
  if (!type || !isOneOf(SEARCH_PAGE_TYPES, type)) return INVALID

  const state: SearchUrlState = {
    type: type as SearchType,
    genre: [],
    status: [],
    format: [],
    page: 1,
  }
  const allowedKeys = SEARCH_KEYS_BY_TYPE[state.type]
  const seen = new Set<string>()

  for (const segment of rest) {
    const pair = splitSegment(segment)
    if (!pair) return INVALID
    const [key, value] = pair
    if (!isOneOf(SEARCH_URL_KEYS, key) || seen.has(key) || !value) {
      return INVALID
    }
    if (!allowedKeys.includes(key)) return INVALID
    seen.add(key)
    if (!applySegment(state, key, value)) return INVALID
  }

  if (state.sort === 'relevance' && !state.q) return INVALID
  return { ok: true, state }
}
