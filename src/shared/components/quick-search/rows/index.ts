/**
 * Row mapping and ranking of the quick-search results.
 *
 * @module shared/components/quick-search/rows
 */
export { buildFullSearchHref, isRaw } from './guards'
export type { Raw } from './guards'
export { getMinQueryLength, toQuickRows } from './mapper'
export { getMatchScore, rankGroups } from './ranking'
