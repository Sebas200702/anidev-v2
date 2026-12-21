/**
 * State transitions behind the search page links (chips, tabs).
 *
 * @module domains/search/utils/search-links/transitions
 */
import { SEARCH_REQUIRED_ARRAY_FACETS } from '@search/constants'
import type {
  SearchSlugFacet,
  SearchType,
  SearchUrlState,
} from '@search/utils/search-url'

/** Facets holding MAL ids. */
export type SearchIdFacet = 'producer' | 'magazine'

/** Single-valued facets. */
export type SearchScalarFacet =
  | 'year'
  | 'yearRange'
  | 'season'
  | 'decade'
  | 'scoreMin'
  | 'min'
  | 'sort'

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
  if (key === 'yearRange') {
    return { ...state, yearFrom: undefined, yearTo: undefined, page: 1 }
  }
  const current = state[key]
  if (Array.isArray(current)) {
    const list = current.filter((item) => item !== value)
    const keepEmpty = SEARCH_REQUIRED_ARRAY_FACETS.has(key)
    return {
      ...state,
      [key]: list.length || keepEmpty ? list : undefined,
      page: 1,
    }
  }
  return { ...state, [key]: undefined, page: 1 }
}

/**
 * Same query in another catalog, facets cleared (they rarely carry over).
 * An image search (S27) only exists in the anime catalog and stays there.
 */
export const switchSearchCatalog = (
  state: SearchUrlState,
  type: SearchType
): SearchUrlState => ({
  type,
  q: state.q,
  ...(type === 'anime' && state.img ? { img: state.img } : {}),
  genre: [],
  status: [],
  format: [],
  page: 1,
})
