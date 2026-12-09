/**
 * Pure state transitions behind the chips and tabs of the search page.
 *
 * @module domains/search/utils/search-links/transitions
 * @remarks
 * Each returns a new {@link SearchUrlState}; the component turns it into an
 * `href` with `buildSearchPath`, so every control stays a real link.
 */
import type { SearchType, SearchUrlState } from '@search/utils/search-url'

/** Facet keys that hold a list of slugs. */
export type SearchListFacet = 'genre' | 'status' | 'format'

/** Facet key that holds a list of producer ids. */
export type SearchProducerFacet = 'producer'

/** Facet keys that hold one value. */
export type SearchScalarFacet = 'year' | 'season' | 'scoreMin'

/**
 * State without one facet value (list facets) or without the facet itself
 * (scalar facets). The page resets to 1 because the result set changed.
 */
export const removeSearchFacet = (
  state: SearchUrlState,
  key: SearchListFacet | SearchProducerFacet | SearchScalarFacet,
  value?: string
): SearchUrlState => {
  if (key === 'genre' || key === 'status' || key === 'format') {
    return {
      ...state,
      [key]: state[key].filter((item) => item !== value),
      page: 1,
    }
  }
  if (key === 'producer') {
    const producer = state.producer?.filter((id) => String(id) !== value)
    return {
      ...state,
      producer: producer?.length ? producer : undefined,
      page: 1,
    }
  }
  return { ...state, [key]: undefined, page: 1 }
}

/** State of another catalog tab: keeps the keyword, drops the anime facets. */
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
