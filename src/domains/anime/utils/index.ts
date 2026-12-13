/**
 * Public exports for anime domain utils.
 *
 * @module domains/anime/utils
 */
export {
  buildAnimeFeatureView,
  type AnimeFeatureView,
} from './anime-feature-view'
export { hasSearchIntent } from './search-intent'
export {
  type AnimeDetailSections,
  loadAnimeDetailSections,
} from './load-anime-detail-sections'
export { MAX_MAL_ID, parseMalId } from './parse-mal-id'
export {
  type AnimePageResolution,
  resolveAnimePage,
} from './resolve-anime-page'
export { formatPersonName } from './person-name'
export { rotateCarouselItem, rotateFeature } from './rotate-artwork'
export {
  ANIME_DETAIL_TABS,
  ANIME_TAB_SWAPPED_EVENT,
  type AnimeDetailTab,
  type AnimeDetailTabLink,
  buildAnimeTabHref,
  buildAnimeTabPartialHref,
  getAvailableTabs,
  isAnimeTabAvailable,
  matchAnimeTabHref,
  parseAnimeDetailTab,
  summarizeItems,
} from './anime-detail-tab'
