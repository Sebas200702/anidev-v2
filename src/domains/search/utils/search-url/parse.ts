/**
 * Parser for the segments of a composed search URL.
 *
 * @module domains/search/utils/search-url/parse
 */
import {
  animeSortFields,
  MAX_UPCOMING_YEARS,
  PRODUCER_ID_MAX,
} from '@anime/constants'
import {
  CATALOG_SEARCH_TYPES,
  SEARCH_MAX_FACET_VALUES,
  SEARCH_MAX_PAGE,
  SEARCH_NON_ANIME_KEYS,
  SEARCH_QUERY_MAX_LENGTH,
  SEARCH_SEASONS,
  SEARCH_URL_KEYS,
} from '@search/constants'
import { normalizeFacet, slugify } from './slug'
import type { SearchParseResult, SearchType, SearchUrlState } from './types'

const INVALID: SearchParseResult = { ok: false }
const FACET_KEYS = ['genre', 'status', 'format'] as const

const isOneOf = <T extends string>(
  list: readonly T[],
  value: string
): value is T => (list as readonly string[]).includes(value)

/** Splits `key-value` on the first hyphen; keys never contain one. */
const splitSegment = (segment: string): [string, string] | null => {
  const index = segment.indexOf('-')
  if (index < 1) return null
  return [segment.slice(0, index), segment.slice(index + 1)]
}

const parseFacet = (value: string): string[] | null => {
  const parts = normalizeFacet(value.split('+'))
  if (!parts.length || parts.length > SEARCH_MAX_FACET_VALUES) return null
  return parts
}

const parseProducers = (value: string): number[] | null => {
  const ids = [...new Set(value.split('+'))]
  if (!ids.length || ids.length > SEARCH_MAX_FACET_VALUES) return null
  const numbers = ids.map((id) =>
    /^[1-9]\d{0,9}$/.test(id) ? Number(id) : Number.NaN
  )
  return numbers.every((id) => id <= PRODUCER_ID_MAX)
    ? numbers.sort((a, b) => a - b)
    : null
}

const parseInteger = (value: string, min: number, max: number) => {
  if (!/^\d{1,5}$/.test(value)) return null
  const number = Number(value)
  return number >= min && number <= max ? number : null
}

/** Applies one validated `key-value` pair to `state`; false when invalid. */
const applySegment = (
  state: SearchUrlState,
  key: (typeof SEARCH_URL_KEYS)[number],
  value: string
): boolean => {
  if (isOneOf(FACET_KEYS, key)) {
    const facet = parseFacet(value)
    if (!facet) return false
    state[key] = facet
    return true
  }
  if (key === 'producer') {
    const producer = parseProducers(value)
    if (!producer) return false
    state.producer = producer
    return true
  }
  if (key === 'q') {
    const slug = slugify(value)
    if (!slug) return false
    const q = slug.replaceAll('-', ' ')
    if (q.length > SEARCH_QUERY_MAX_LENGTH) return false
    state.q = q
    return true
  }
  if (key === 'year') {
    const year = parseInteger(
      value,
      1900,
      new Date().getFullYear() + MAX_UPCOMING_YEARS
    )
    if (year === null) return false
    state.year = year
    return true
  }
  if (key === 'season') {
    if (!isOneOf(SEARCH_SEASONS, value)) return false
    state.season = value
    return true
  }
  if (key === 'score') {
    if (!/^\d{1,2}(\.\d)?$/.test(value)) return false
    const score = Number(value)
    if (score > 10) return false
    state.scoreMin = score
    return true
  }
  if (key === 'sort') {
    if (!isOneOf(animeSortFields, value)) return false
    state.sort = value
    return true
  }
  const page = parseInteger(value, 1, SEARCH_MAX_PAGE)
  if (page === null) return false
  state.page = page
  return true
}

/**
 * Parses the segments that follow `/search` (`['anime', 'q-berserk', …]`).
 *
 * @remarks
 * Order-insensitive and lenient about spelling (the caller redirects to the
 * canonical path), strict about meaning: unknown keys, duplicates, empty or
 * out-of-range values, facets on a non-anime catalog and `sort-relevance`
 * without a query are all invalid.
 */
export const parseSearchPath = (
  segments: readonly string[]
): SearchParseResult => {
  const [type, ...rest] = segments
  if (!type || !isOneOf(CATALOG_SEARCH_TYPES, type)) return INVALID

  const state: SearchUrlState = {
    type: type as SearchType,
    genre: [],
    status: [],
    format: [],
    page: 1,
  }
  const seen = new Set<string>()

  for (const segment of rest) {
    const pair = splitSegment(segment)
    if (!pair) return INVALID
    const [key, value] = pair
    if (!isOneOf(SEARCH_URL_KEYS, key) || seen.has(key) || !value) {
      return INVALID
    }
    if (type !== 'anime' && !isOneOf(SEARCH_NON_ANIME_KEYS, key)) {
      return INVALID
    }
    seen.add(key)
    if (!applySegment(state, key, value)) return INVALID
  }

  if (state.sort === 'relevance' && !state.q) return INVALID
  return { ok: true, state }
}
