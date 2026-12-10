/**
 * Builder of canonical composed search URLs.
 *
 * @module domains/search/utils/search-url/build
 */
import { SEARCH_PATH_PREFIX } from '@search/constants'
import { parseSearchPath } from './parse'
import { normalizeFacet, slugify } from './slug'
import type { SearchSlugFacet, SearchUrlState } from './types'

const encode = (value: string) => encodeURIComponent(value)

const facetSegment = (
  key: SearchSlugFacet,
  values: readonly string[] | undefined
) => {
  const facet = normalizeFacet(values ?? [])
  return facet.length ? [`${key}-${facet.map(encode).join('+')}`] : []
}

const idsSegment = (key: string, ids: readonly number[] | undefined) =>
  ids?.length
    ? [`${key}-${[...new Set(ids)].sort((a, b) => a - b).join('+')}`]
    : []

const numberSegment = (key: string, value: number | undefined) =>
  value !== undefined ? [`${key}-${value}`] : []

/**
 * Builds the one canonical path for a state: fixed key order (that of
 * `SEARCH_URL_KEYS`), defaults (`page-1`, `sort-relevance` with a query)
 * omitted, facets and ids sorted.
 */
export const buildSearchPath = (state: SearchUrlState): string => {
  const q = state.q ? slugify(state.q) : ''
  const isDefaultSort = !state.sort || (state.sort === 'relevance' && !!q)
  const segments = [
    ...(q ? [`q-${encode(q)}`] : []),
    ...facetSegment('genre', state.genre),
    ...facetSegment('status', state.status),
    ...facetSegment('format', state.format),
    ...facetSegment('demo', state.demo),
    ...facetSegment('role', state.role),
    ...facetSegment('kind', state.kind),
    ...facetSegment('lang', state.lang),
    ...facetSegment('listen', state.listen),
    ...idsSegment('producer', state.producer),
    ...idsSegment('magazine', state.magazine),
    ...(state.year ? [`year-${state.year}`] : []),
    ...(state.season ? [`season-${state.season}`] : []),
    ...numberSegment('decade', state.decade),
    ...numberSegment('score', state.scoreMin),
    ...numberSegment('min', state.min),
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
