/**
 * Public exports of the composed search-URL codec.
 *
 * @module domains/search/utils/search-url
 */
export {
  buildSearchPath,
  canonicalSearchPath,
  imageSearchHref,
} from './build'
export { legacyQueryToSearchState } from './legacy'
export { mergeQueryIntoSearchState } from './merge'
export { parseSearchPath } from './parse'
export type {
  SearchParseResult,
  SearchSeason,
  SearchSlugFacet,
  SearchType,
  SearchUrlKey,
  SearchUrlState,
} from './types'
export { getYearRangeLabel } from './year-range'
export { normalizeFacet, slugify } from './slug'
