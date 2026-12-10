/**
 * Types of the search facets repository.
 *
 * @module domains/search/repositories/search-facets/types
 */

/** Filter fields that carry catalog-wide option counts. */
export type TitleFacet = 'format' | 'status' | 'genre' | 'demo'

/** Title count per stored value, per filter field. */
export type TitleFacetCounts = Partial<
  Record<TitleFacet, Record<string, number>>
>
