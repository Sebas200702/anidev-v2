/**
 * Facet values the search facets service resolves from a URL state.
 *
 * @module domains/search/types/search-facets-service-types
 */
/** Catalog values for the facets of a state; absent keys are unfiltered. */
export interface ResolvedFacets {
  genre?: string[]
  status?: string[]
  type?: string[]
  demographic?: string[]
  language?: string[]
  /** Studio names, in the order of `state.producer` (`Studio #id` when unknown). */
  producer?: string[]
  /** Magazine names, in the order of `state.magazine`. */
  magazine?: string[]
}
