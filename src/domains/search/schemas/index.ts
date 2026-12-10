/**
 * Public exports for search domain Zod schemas.
 *
 * @module domains/search/schemas
 */
export {
  searchHistoryQuerySchema,
  searchHistoryEntrySchema,
  getSearchHistorySchema,
  deleteSearchHistorySchema,
  searchHistoryListResponseSchema,
  searchHistoryClearResponseSchema,
} from './search-history-schema'
export {
  catalogSearchQuerySchema,
  catalogSearchRequestSchema,
  catalogSearchResponseSchema,
} from './catalog-search-schema'
export {
  animeSearchCardSchema,
  artistSearchCardSchema,
  characterSearchCardSchema,
  magazineSearchCardSchema,
  mangaSearchCardSchema,
  searchVoiceActorSchema,
  staffSearchCardSchema,
  studioSearchCardSchema,
} from './catalog-search-card-schema'
export {
  catalogSearchAllGroupSchema,
  catalogSearchAllQuerySchema,
  catalogSearchAllRequestSchema,
  catalogSearchAllResponseSchema,
  catalogSearchAllResultSchema,
  type CatalogSearchAllGroup,
  type CatalogSearchAllQuery,
} from './catalog-search-all-schema'
export {
  searchTrendingEntrySchema,
  searchTrendingQuerySchema,
  searchTrendingRequestSchema,
  searchTrendingResponseSchema,
  searchTrendingResultSchema,
  type SearchTrendingQuery,
  type TrendingSearch,
} from './search-trending-schema'
