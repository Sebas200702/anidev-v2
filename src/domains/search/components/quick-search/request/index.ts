/**
 * Catalog requests and the search flow of the quick-search modal.
 *
 * @module domains/search/components/quick-search/request
 */
export { QuickSearchRequestError } from './errors'
export { fetchAllGroups, fetchCatalog } from './requests'
export type { CatalogPage } from './requests'
export { search } from './search-flow'
