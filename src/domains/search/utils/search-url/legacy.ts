/**
 * Query-string → search state, for the GET filter form and old links.
 *
 * @module domains/search/utils/search-url/legacy
 * @remarks
 * The search bar and filter panel submit a plain `GET /search?…` form (so
 * they work without JavaScript), and older links used `?query=&genre=`. Both
 * are read here and the route 301s to the canonical path. The same readers
 * feed {@link mergeQueryIntoSearchState}, which applies query parameters found
 * on an already composed path. Each parameter is
 * turned into a candidate URL segment and validated by the real parser, so
 * this module adds no rules of its own: a value the path would reject is
 * dropped on its own, and the rest of the search survives.
 */
import {
  SEARCH_LEGACY_ALIASES,
  SEARCH_LIST_KEYS,
  SEARCH_PAGE_TYPES,
  SEARCH_URL_KEYS,
} from '@search/constants'
import { parseSearchPath } from './parse'
import { slugify } from './slug'
import type { SearchType, SearchUrlKey, SearchUrlState } from './types'
import { isOneOf } from './values'

/**
 * How `?type=` reads: a catalog (`?type=manga`), or — on links that predate
 * catalogs — an anime format (`?type=TV`).
 */
export type TypeParamRole = 'catalog' | 'format'

export const collectQueryValues = (
  params: URLSearchParams,
  typeParamRole: TypeParamRole
) => {
  const values = new Map<SearchUrlKey, string[]>()
  const add = (key: SearchUrlKey, raw: string) => {
    const parts = raw
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
    if (parts.length) values.set(key, [...(values.get(key) ?? []), ...parts])
  }
  for (const [rawKey, raw] of params) {
    // `?type=TV` predates catalogs: a non-catalog type is an anime format.
    if (rawKey === 'type') {
      if (typeParamRole === 'format') add('format', raw)
      continue
    }
    const key = SEARCH_LEGACY_ALIASES[rawKey] ?? rawKey
    // The score slider submits 0 when left at its start: no minimum.
    if (key === 'score' && Number(raw) === 0) continue
    if (isOneOf(SEARCH_URL_KEYS, key)) add(key, raw)
  }
  return values
}

export const buildSegment = (key: SearchUrlKey, list: readonly string[]) => {
  if (key === 'q') return `q-${slugify(list.join(' '))}`
  return SEARCH_LIST_KEYS.includes(key)
    ? `${key}-${list.join('+')}`
    : `${key}-${list[0]}`
}

/**
 * Reads a search state from query parameters, dropping invalid values.
 *
 * @param params - `?type=&q=&genre=…` (repeated or comma-separated values)
 * @returns A valid state. When `type` is not a page type: the anime catalog,
 * or `all` (the `/search` landing) if no parameter is a valid search value
 */
export const legacyQueryToSearchState = (
  params: URLSearchParams
): SearchUrlState => {
  const rawType = params.get('type')?.toLowerCase() ?? ''
  const isPageType = isOneOf(SEARCH_PAGE_TYPES, rawType)
  const type: SearchType = isPageType ? rawType : 'anime'

  const image = params.get('img')?.trim()
  const segments = [
    ...[...collectQueryValues(params, isPageType ? 'catalog' : 'format')].map(
      ([key, list]) => buildSegment(key, list)
    ),
    // The image filter form carries the image id (S27); the parser validates it.
    ...(image ? [`img-${image}`] : []),
  ]
  const query = segments.filter(
    (segment) => segment.startsWith('q-') && parseSearchPath([type, segment]).ok
  )
  const valid = segments.filter(
    (segment) => parseSearchPath([type, ...new Set([...query, segment])]).ok
  )
  // Tracking or blank params are not a search: the route sends them to /search.
  if (!isPageType && !valid.length) {
    return { type: 'all', genre: [], status: [], format: [], page: 1 }
  }
  const result = parseSearchPath([type, ...new Set([...query, ...valid])])
  if (result.ok) return result.state
  return { type, genre: [], status: [], format: [], page: 1 }
}
