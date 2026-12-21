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

const buildFacetSegment = (
  key: SearchSlugFacet,
  values: readonly string[] | undefined
) => {
  const facet = normalizeFacet(values ?? [])
  return facet.length ? [`${key}-${facet.map(encode).join('+')}`] : []
}

const buildIdsSegment = (key: string, ids: readonly number[] | undefined) =>
  ids?.length
    ? [`${key}-${[...new Set(ids)].sort((a, b) => a - b).join('+')}`]
    : []

const buildNumberSegment = (key: string, value: number | undefined) =>
  value !== undefined ? [`${key}-${value}`] : []

/**
 * Builds the one canonical path for a state: fixed key order (that of
 * `SEARCH_URL_KEYS`), defaults (`page-1`, `sort-relevance` with a query)
 * omitted, facets and ids sorted.
 */
export const buildSearchPath = (state: SearchUrlState): string => {
  const q = state.q ? slugify(state.q) : ''
  const hasSource = !!q || !!state.img
  const isDefaultSort = !state.sort || (state.sort === 'relevance' && hasSource)
  const segments = [
    ...(q ? [`q-${encode(q)}`] : []),
    ...(state.img ? [`img-${state.img}`] : []),
    ...buildFacetSegment('genre', state.genre),
    ...buildFacetSegment('status', state.status),
    ...buildFacetSegment('format', state.format),
    ...buildFacetSegment('demo', state.demo),
    ...buildFacetSegment('role', state.role),
    ...buildFacetSegment('kind', state.kind),
    ...buildFacetSegment('lang', state.lang),
    ...buildFacetSegment('listen', state.listen),
    ...buildIdsSegment('producer', state.producer),
    ...buildIdsSegment('magazine', state.magazine),
    ...(state.year ? [`year-${state.year}`] : []),
    ...buildNumberSegment('from', state.yearFrom),
    ...buildNumberSegment('to', state.yearTo),
    ...(state.season ? [`season-${state.season}`] : []),
    ...buildNumberSegment('decade', state.decade),
    ...buildNumberSegment('score', state.scoreMin),
    ...buildNumberSegment('min', state.min),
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

/**
 * Canonical path of the image search page for a result id (S27):
 * `/search/anime/img-<id>`.
 */
export const imageSearchHref = (id: string): string =>
  buildSearchPath({
    type: 'anime',
    img: id,
    genre: [],
    status: [],
    format: [],
    page: 1,
  })
