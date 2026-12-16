/**
 * Query parameters merged into a path-derived search state.
 *
 * @module domains/search/utils/search-url/merge
 * @remarks
 * `/search/characters?q=levi` carries the same intent as a composed path, so
 * the route folds the query into the path state and 301s to the canonical
 * URL. Reading and validation reuse the legacy reader's helpers and the real
 * path parser: this module adds no parsing rules. A value the path's type
 * would reject is dropped on its own; the rest of the query survives.
 */
import { SEARCH_LIST_KEYS, SEARCH_PAGE_TYPES } from '@search/constants'
import { buildSearchPath } from './build'
import { buildSegment, collectQueryValues } from './legacy'
import { parseSearchPath } from './parse'
import type { SearchUrlState } from './types'
import { isOneOf } from './values'

/** Key of a `key-value` segment. */
const keyOf = (segment: string) => segment.split('-', 1)[0]

/**
 * Folds query parameters into `state`: values for a key the path already
 * holds are added to (list facets) or override (`q`, ranges, sort, page);
 * the path's catalog always wins over `?type=`.
 *
 * @param state - State parsed from the path
 * @param params - The request's query string
 * @returns A valid state; `state` itself when no parameter applies
 */
export const mergeQueryIntoSearchState = (
  state: SearchUrlState,
  params: URLSearchParams
): SearchUrlState => {
  const rawType = params.get('type')?.toLowerCase() ?? ''
  const role = isOneOf(SEARCH_PAGE_TYPES, rawType) ? 'catalog' : 'format'
  const entries = [...collectQueryValues(params, role)].sort(
    ([a], [b]) => Number(b === 'q') - Number(a === 'q')
  )

  let segments = buildSearchPath(state).split('/').slice(3)
  for (const [key, list] of entries) {
    const prior = segments.find((segment) => keyOf(segment) === key)
    const priorValues =
      prior && SEARCH_LIST_KEYS.includes(key)
        ? prior.slice(key.length + 1).split('+')
        : []
    const candidate = buildSegment(key, [...new Set([...priorValues, ...list])])
    const next = [...segments.filter((s) => keyOf(s) !== key), candidate]
    if (parseSearchPath([state.type, ...next]).ok) segments = next
  }

  const result = parseSearchPath([state.type, ...segments])
  return result.ok ? result.state : state
}
