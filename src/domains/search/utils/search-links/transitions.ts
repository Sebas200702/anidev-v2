/**
 * State transitions behind the search page links (chips, tabs).
 *
 * @module domains/search/utils/search-links/transitions
 */
import type {
  SearchSlugFacet,
  SearchType,
  SearchUrlState,
} from '@search/utils/search-url'

/** The original anime list facets (kept for existing callers). */
export type SearchListFacet = 'genre' | 'status' | 'format'

/** Facets holding MAL ids. */
export type SearchIdFacet = 'producer' | 'magazine'

/** @deprecated Use {@link SearchIdFacet}. */
export type SearchProducerFacet = 'producer'

/** Single-valued facets. */
export type SearchScalarFacet =
  | 'year'
  | 'season'
  | 'decade'
  | 'scoreMin'
  | 'min'
  | 'sort'

const REQUIRED_ARRAYS: readonly string[] = ['genre', 'status', 'format']

/**
 * The state without one facet value (or without a scalar facet), back on
 * page 1 — the link of an active-filter chip.
 */
export const removeSearchFacet = (
  state: SearchUrlState,
  key: SearchSlugFacet | SearchIdFacet | SearchScalarFacet,
  value?: string
): SearchUrlState => {
  if (key === 'producer' || key === 'magazine') {
    const ids = state[key]?.filter((id) => String(id) !== value)
    return { ...state, [key]: ids?.length ? ids : undefined, page: 1 }
  }
  const current = state[key]
  if (Array.isArray(current)) {
    const list = current.filter((item) => item !== value)
    // genre/status/format are required arrays; the newer facets are optional.
    const keepEmpty = REQUIRED_ARRAYS.includes(key)
    return {
      ...state,
      [key]: list.length || keepEmpty ? list : undefined,
      page: 1,
    }
  }
  return { ...state, [key]: undefined, page: 1 }
}

/** Same query in another catalog, facets cleared (they rarely carry over). */
export const switchSearchCatalog = (
  state: SearchUrlState,
  type: SearchType
): SearchUrlState => ({
  type,
  q: state.q,
  genre: [],
  status: [],
  format: [],
  page: 1,
})
