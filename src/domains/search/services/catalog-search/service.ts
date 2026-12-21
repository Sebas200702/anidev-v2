/**
 * Catalog search across anime, printed media, music, characters, artists,
 * staff and studios.
 *
 * @module domains/search/services/catalog-search/service
 */
import type { StaleResult } from '@lib/cache/cache-store-types'
import { enrichCatalogPage } from '@search/services/catalog-search/enrich'
import type { CatalogPageRequest } from '@search/mappers/catalog-request'
import { fetchCatalogPage } from './fetch-page'
import { fetchCatalogRequest } from './fetch-request'
import type {
  CatalogSearchQuery,
  CatalogSearchResult,
} from '@search/types/catalog-search-service-types'

/**
 * Searches one catalog and enriches its cards with search-only fields.
 *
 * @remarks
 * The page comes from the catalog's own cached list service
 * ({@link fetchCatalogPage}); {@link enrichCatalogPage} then adds the extra
 * fields of the quick-search rows with one batched query per page, leaving
 * the shared card schemas of the list pages untouched.
 */
export const catalogSearchService = {
  /**
   * Searches one catalog.
   *
   * @param query - Validated `{ q, type, page, limit }`
   * @returns `{ value, isStale }` — the tagged page of cards and the total
   * @throws {InfraError} On repository or cache failures of the list itself
   */
  async search(
    query: CatalogSearchQuery
  ): Promise<StaleResult<CatalogSearchResult>> {
    const { value, isStale } = await fetchCatalogPage(query)
    return { value: await enrichCatalogPage(value), isStale }
  },

  /**
   * Fetches one page of a fully-filtered catalog request (the search page).
   *
   * @param request - From {@link mapCatalogRequest}
   * @returns `{ value, isStale }` — the tagged, enriched page and the total
   * @throws {InfraError} On repository or cache failures of the list itself
   */
  async searchRequest(
    request: CatalogPageRequest
  ): Promise<StaleResult<CatalogSearchResult>> {
    const { value, isStale } = await fetchCatalogRequest(request)
    return { value: await enrichCatalogPage(value), isStale }
  },
}
