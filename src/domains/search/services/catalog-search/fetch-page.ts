/**
 * Plain page of cards of one catalog for a free-text query.
 *
 * @module domains/search/services/catalog-search/fetch-page
 */
import type { StaleResult } from '@lib/cache/cache-store-types'
import { mapCatalogRequest } from '@search/mappers/catalog-request'
import { fetchCatalogRequest } from './fetch-request'
import type {
  CatalogSearchCardsPage,
  CatalogSearchQuery,
} from '@search/types/catalog-search-service-types'

/**
 * Searches one catalog by text only (the `GET /api/search` contract).
 *
 * @remarks
 * Both lists match the query against titles **and** synonyms through their
 * `pg_trgm` indexes, keep the fail-closed parental floor and their own cache.
 * Music matches the theme title and characters their name; both also match
 * the title of their (non-adult) anime, so searching an anime title lists
 * its themes or its cast. Artists, staff and studios match their name.
 * Every type ranks the closest match first, then the most popular
 * (`@lib/db/text-rank`). `studios` lists anime companies (studios,
 * producers, licensors) and `magazines` manga magazines, each matched only
 * on its own titles. The request goes through the same mapper as the search
 * page ({@link mapCatalogRequest}) with no facets.
 *
 * @param query - Validated `{ q, type, page, limit }`
 * @returns `{ value, isStale }` — the tagged page of plain cards and the total
 * @throws {InfraError} On repository or cache failures
 */
export const fetchCatalogPage = ({
  q,
  type,
  page,
  limit,
}: CatalogSearchQuery): Promise<StaleResult<CatalogSearchCardsPage>> =>
  fetchCatalogRequest(
    mapCatalogRequest(
      { type, q, genre: [], status: [], format: [], page },
      {},
      limit
    )
  )
