/**
 * Loads what each kind of search page renders.
 *
 * @module domains/search/services/search-page/service
 * @remarks
 * The page route stays a thin container: it parses the URL and picks the
 * view, this service gathers the data. Each catalog is still searched by its
 * own cached service ({@link catalogSearchService}); this only composes them.
 */
import { SEARCH_ALL_PAGE_LIMIT, SEARCH_PAGE_SIZE } from '@search/constants'
import {
  type CatalogState,
  mapCatalogRequest,
} from '@search/mappers/catalog-request'
import { catalogSearchService } from '@search/services/catalog-search'
import { catalogSearchAllService } from '@search/services/catalog-search-all'
import { searchFacetsService } from '@search/services/search-facets'
import { getFeaturedResult } from './featured'
import { loadLanding } from './landing'
import { rankAllGroups } from './rank'
import type { AllPageView, CatalogPageView } from './types'

/**
 * Data of the landing, the All page and a single-catalog page.
 *
 * @see {@link recordSearchExecution} for the execution counter
 */
export const searchPageService = {
  /**
   * True when every facet slug of the state is known; queries nothing else,
   * so a too-short query still 404s on an unknown facet.
   */
  async hasKnownFacets(state: CatalogState): Promise<boolean> {
    return (await searchFacetsService.resolve(state)).ok
  },

  /**
   * One filtered catalog page; its top result on page 1.
   *
   * @returns `{ ok: false }` when a facet slug is unknown (the route 404s)
   * @throws {InfraError} On failures of the catalog list itself
   */
  async loadCatalog(
    state: CatalogState,
    size: number = SEARCH_PAGE_SIZE
  ): Promise<CatalogPageView> {
    const facets = await searchFacetsService.resolve(state)
    if (!facets.ok) return { ok: false }
    const { value, isStale } = await catalogSearchService.searchRequest(
      mapCatalogRequest(state, facets.filters, size)
    )
    const featured =
      state.page === 1
        ? await getFeaturedResult(value.type, value.list)
        : undefined
    return {
      ok: true,
      result: value,
      labels: facets.filters,
      isStale,
      featured,
    }
  },

  /**
   * Every catalog for one query, best-matching catalog first
   * ({@link rankAllGroups}); the top result is that catalog's first card.
   *
   * @throws {InfraError} When no catalog could be searched
   */
  async loadAll(q: string): Promise<AllPageView> {
    const { value, isStale } = await catalogSearchAllService.search({
      q,
      limit: SEARCH_ALL_PAGE_LIMIT,
    })
    const groups = rankAllGroups(q, value)
    const top = groups.find(({ list }) => list.length > 0)
    const featured = top
      ? await getFeaturedResult(top.type, top.list)
      : undefined
    return { groups, isStale, featured }
  },

  /** The landing ({@link loadLanding}). */
  loadLanding,
}
