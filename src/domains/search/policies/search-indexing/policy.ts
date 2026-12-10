/**
 * Decides whether a composed search page may be indexed.
 *
 * @module domains/search/policies/search-indexing/policy
 * @remarks
 * Every composed URL with results is crawlable, but the space is unbounded, so
 * the tail is `noindex,follow` (links still discovered, page not indexed).
 */
import {
  SEARCH_MAX_INDEXED_FACETS,
  SEARCH_MAX_INDEXED_PAGE,
  SEARCH_QUERY_MIN_RUNS,
} from '@search/constants'
import type { SearchUrlState } from '@search/utils/search-url'

/** Why a page is, or is not, indexable. */
export type SearchIndexingReason =
  | 'indexable'
  | 'no-results'
  | 'deep-page'
  | 'too-many-facets'
  | 'unproven-query'

/** Input of {@link getSearchIndexing}. */
export interface SearchIndexingInput {
  state: SearchUrlState
  /** Total results of the executed search. */
  total: number
  /** Executions counted for the free-text path (`0` when unknown). */
  runs: number
}

/**
 * Facet *segments* applied (a multi-value segment counts once): every key
 * but the type, the query, the sort and the page, whatever its catalog.
 */
const countFacets = ({
  type: _type,
  q: _q,
  sort: _sort,
  page: _page,
  ...facets
}: SearchUrlState): number =>
  Object.values(facets).filter((value) =>
    Array.isArray(value) ? value.length > 0 : value !== undefined
  ).length

/** `{ shouldIndex, reason }` for one executed search page. */
export const getSearchIndexing = ({
  state,
  total,
  runs,
}: SearchIndexingInput): {
  shouldIndex: boolean
  reason: SearchIndexingReason
} => {
  const deny = (reason: SearchIndexingReason) => ({
    shouldIndex: false,
    reason,
  })
  if (total === 0) return deny('no-results')
  if (state.page > SEARCH_MAX_INDEXED_PAGE) return deny('deep-page')
  if (countFacets(state) > SEARCH_MAX_INDEXED_FACETS) {
    return deny('too-many-facets')
  }
  if (state.q && runs < SEARCH_QUERY_MIN_RUNS) return deny('unproven-query')
  return { shouldIndex: true, reason: 'indexable' }
}
