/**
 * Row mapping and ranking of search hits, shared by the quick-search modal
 * (client) and the search page (server).
 *
 * @module domains/search/utils/search-rows
 */
export * from './constants'
export { buildFullSearchHref, isRaw } from './guards'
export type { Raw } from './guards'
export { getMinQueryLength, toQuickRows } from './mapper'
export { getMatchScore, rankGroups } from './ranking'
export type * from './types'
