/**
 * Builder of canonical composed search URLs.
 *
 * @module domains/search/utils/search-url/build
 */
import { SEARCH_PATH_PREFIX } from '@search/constants'
import { parseSearchPath } from './parse'
import { normalizeFacet, slugify } from './slug'
import type { SearchUrlState } from './types'

const encode = (value: string) => encodeURIComponent(value)

const facetSegment = (key: string, values: readonly string[]) => {
  const facet = normalizeFacet(values)
  return facet.length ? [`${key}-${facet.map(encode).join('+')}`] : []
}

/**
 * Builds the one canonical path for a state: fixed key order, defaults
 * (`page-1`, `sort-relevance` with a query) omitted, facets sorted.
 */
export const buildSearchPath = (state: SearchUrlState): string => {
  const q = state.q ? slugify(state.q) : ''
  const isDefaultSort = !state.sort || (state.sort === 'relevance' && !!q)
  const segments = [
    ...(q ? [`q-${encode(q)}`] : []),
    ...facetSegment('genre', state.genre),
    ...facetSegment('status', state.status),
    ...facetSegment('format', state.format),
    ...(state.producer?.length
      ? [
          `producer-${[...new Set(state.producer)].sort((a, b) => a - b).join('+')}`,
        ]
      : []),
    ...(state.year ? [`year-${state.year}`] : []),
    ...(state.season ? [`season-${state.season}`] : []),
    ...(state.scoreMin !== undefined ? [`score-${state.scoreMin}`] : []),
    ...(isDefaultSort ? [] : [`sort-${state.sort}`]),
    ...(state.page > 1 ? [`page-${state.page}`] : []),
  ]
  return [SEARCH_PATH_PREFIX, state.type, ...segments].join('/')
}

/**
 * Canonical path for raw URL segments, or `null` when they are invalid.
 * The route compares it with the requested path and redirects on a mismatch.
 */
export const canonicalSearchPath = (
  segments: readonly string[]
): string | null => {
  const result = parseSearchPath(segments)
  return result.ok ? buildSearchPath(result.state) : null
}
