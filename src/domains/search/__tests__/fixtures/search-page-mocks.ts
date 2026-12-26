/**
 * Test fixture: mock handles and module factories for the search page loader tests.
 *
 * @module domains/search/__tests__/fixtures/search-page-mocks
 * @remarks
 * Build the handles inside `vi.hoisted`, then feed the factories to each `vi.mock`.
 */
import { vi } from 'vitest'

export const createSearchPageMocks = () => ({
  resolve: vi.fn(),
  listPopularGenres: vi.fn(),
  searchRequest: vi.fn(),
  fetchCatalogRequest: vi.fn(),
  searchAll: vi.fn(),
  getPreview: vi.fn(),
  listTrending: vi.fn(),
  listHistory: vi.fn(),
  listCards: vi.fn(),
  trendingArt: vi.fn(),
  enrichCatalogPage: vi.fn(),
})

export type SearchPageMocks = ReturnType<typeof createSearchPageMocks>

export const searchPageFactories = (m: SearchPageMocks) => ({
  facets: () => ({
    searchFacetsService: {
      resolve: m.resolve,
      listPopularGenres: m.listPopularGenres,
    },
  }),
  catalog: () => ({
    catalogSearchService: { searchRequest: m.searchRequest },
    fetchCatalogRequest: m.fetchCatalogRequest,
    enrichCatalogPage: m.enrichCatalogPage,
  }),
  listCards: () => ({ listCards: m.listCards }),
  trendingArt: () => ({ loadTrendingArt: m.trendingArt }),
  catalogAll: () => ({ catalogSearchAllService: { search: m.searchAll } }),
  preview: () => ({ searchPreviewService: { getPreview: m.getPreview } }),
  trending: () => ({ searchTrendingService: { list: m.listTrending } }),
  history: () => ({ searchHistoryService: { list: m.listHistory } }),
  logger: () => ({ logger: { warn: vi.fn() } }),
  queryStats: () => ({
    searchQueryStatsService: { record: vi.fn(), getRuns: vi.fn() },
  }),
})
