/**
 * Maps a parsed search URL to the request of its catalog's service.
 *
 * @module domains/search/mappers/catalog-request/mapper
 * @remarks
 * The URL speaks slugs and generic keys (`format`, `min`, `role`); each
 * catalog service has its own parameter names and shapes (comma lists for
 * the list endpoints, arrays for the search services). Facets that needed a
 * vocabulary arrive already resolved ({@link ResolvedFacets}); closed ones
 * (`op`, `main`, `publishing`) are converted here.
 */
import type { ResolvedFacets } from '@search/services/search-facets'
import {
  capitalize,
  compactRecord,
  getExplicitSort,
  joinList,
  listOrUndefined,
  getSingleValue,
} from './helpers'
import type { CatalogPageRequest, CatalogState } from './types'

const themeType = (format: readonly string[]) =>
  getSingleValue(format)?.toUpperCase() as 'OP' | 'ED' | undefined

/**
 * Builds the service request for one page of a catalog.
 *
 * @param state - Parsed URL state (any type but `all`)
 * @param facets - Vocabulary-resolved facets of the state
 * @param limit - Page size
 */
export const mapCatalogRequest = (
  state: CatalogState,
  facets: ResolvedFacets,
  limit: number
): CatalogPageRequest => {
  const { q: query, page } = state
  const paging = { page, limit }

  switch (state.type) {
    case 'anime':
      return {
        type: 'anime',
        params: compactRecord({
          query,
          genre: facets.genre,
          status: facets.status,
          type: facets.type,
          demographic: facets.demographic,
          producer: joinList(state.producer),
          year: state.year,
          yearFrom: state.yearFrom,
          yearTo: state.yearTo,
          season: state.season,
          scoreMin: state.scoreMin,
          sort: (state.sort ?? (query ? 'relevance' : undefined)) as never,
          ...paging,
        }),
      }
    case 'manga':
      return {
        type: 'manga',
        params: compactRecord({
          query,
          genre: joinList(facets.genre),
          status: joinList(facets.status),
          type: joinList(facets.type),
          demographic: joinList(facets.demographic),
          magazine: joinList(state.magazine),
          year: state.year,
          yearFrom: state.yearFrom,
          yearTo: state.yearTo,
          scoreMin: state.scoreMin,
          sort: getExplicitSort(state.sort),
          ...paging,
        }) as never,
      }
    case 'music':
      return {
        type: 'music',
        params: compactRecord({
          query,
          type: themeType(state.format),
          provider: joinList(state.listen),
          year: state.year,
          yearFrom: state.yearFrom,
          yearTo: state.yearTo,
          sort: getExplicitSort(state.sort),
          ...paging,
        }) as never,
      }
    case 'artists':
      return {
        type: 'artists',
        params: compactRecord({
          query,
          type: themeType(state.format),
          minSongs: state.min,
          provider: listOrUndefined(state.listen),
          sort: getExplicitSort(state.sort),
          ...paging,
        }),
      }
    case 'characters':
      return {
        type: 'characters',
        params: compactRecord({
          query,
          role: state.role?.map(capitalize) as never,
          language: facets.language,
          sort: getExplicitSort(state.sort),
          ...paging,
        }),
      }
    case 'staff':
      return {
        type: 'staff',
        params: compactRecord({
          query,
          kind: getSingleValue(state.kind) as never,
          language: facets.language,
          decade: state.decade,
          sort: getExplicitSort(state.sort),
          ...paging,
        }),
      }
    case 'studios':
      return {
        type: 'studios',
        params: compactRecord({
          query,
          role: listOrUndefined(state.role) as never,
          minTitles: state.min,
          decade: state.decade,
          sort: getExplicitSort(state.sort),
          ...paging,
        }),
      }
    case 'magazines':
      return {
        type: 'magazines',
        params: compactRecord({
          query,
          active: state.status.includes('publishing') || undefined,
          minTitles: state.min,
          sort: getExplicitSort(state.sort),
          ...paging,
        }),
      }
  }
}
