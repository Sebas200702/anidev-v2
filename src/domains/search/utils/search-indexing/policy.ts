/**
 * Decides whether a composed search page may be indexed.
 *
 * @module domains/search/utils/search-indexing/policy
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

/** Facet *segments* applied (a multi-value segment counts once). */
const countFacets = ({
  genre,
  status,
  format,
  producer,
  year,
  season,
  scoreMin,
}: SearchUrlState): number =>
  [genre.length, status.length, format.length, producer?.length ?? 0].filter(
    Boolean
  ).length +
  [year, season, scoreMin].filter((value) => value !== undefined).length

/** `{ index, reason }` for one executed search page. */
export const getSearchIndexing = ({
  state,
  total,
  runs,
}: SearchIndexingInput): { index: boolean; reason: SearchIndexingReason } => {
  const deny = (reason: SearchIndexingReason) => ({ index: false, reason })
  if (total === 0) return deny('no-results')
  if (state.page > SEARCH_MAX_INDEXED_PAGE) return deny('deep-page')
  if (countFacets(state) > SEARCH_MAX_INDEXED_FACETS) {
    return deny('too-many-facets')
  }
  if (state.q && runs < SEARCH_QUERY_MIN_RUNS) return deny('unproven-query')
  return { index: true, reason: 'indexable' }
}
