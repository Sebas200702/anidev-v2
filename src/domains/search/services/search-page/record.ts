/**
 * Counts and records one execution of a search page.
 *
 * @module domains/search/services/search-page/record
 */
import { logger } from '@utils/logger-util'
import { searchHistoryService } from '@search/services/search-history'
import { searchQueryStatsService } from '@search/services/search-query-stats'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'

/** Input of {@link recordSearchExecution}. */
export interface RecordSearchExecutionInput {
  state: SearchUrlState
  total: number
  userId?: string
}

/** True when the state filters anything besides type, sort and page. */
const hasFilters = ({ type, q, sort, page, ...facets }: SearchUrlState) =>
  Object.values(facets).some((value) =>
    Array.isArray(value) ? value.length > 0 : value !== undefined
  )

/**
 * Counts a free-text execution (all its pages share one counter) and keeps
 * the signed-in user's history. Best effort: both never fail the page. The
 * history write is fire-and-forget (nothing on the page reads it), so only
 * the counter is awaited.
 *
 * @remarks
 * Only searches with results are counted — a no-result query can never be
 * indexed, and skipping it bounds the counter table against junk queries.
 *
 * An image search (`state.img`, S27) is never counted nor kept in history:
 * its id is a content hash, not something the user typed.
 *
 * @returns How many times the query has run (indexing input), `0` if unknown
 */
export const recordSearchExecution = async ({
  state,
  total,
  userId,
}: RecordSearchExecutionInput): Promise<number> => {
  if (state.img) return 0
  const searchPath = buildSearchPath({ ...state, page: 1 })
  let runs = 0
  if (state.q && total > 0) {
    runs =
      state.page === 1
        ? await searchQueryStatsService.record(searchPath)
        : await searchQueryStatsService.getRuns(searchPath)
  }
  if (userId && state.page === 1 && (state.q || hasFilters(state))) {
    const { type, q, page: _page, ...filters } = state
    void Promise.resolve()
      .then(() =>
        searchHistoryService.record({
          userId,
          scope: type,
          query: q ?? null,
          filters,
        })
      )
      .catch((err: unknown) =>
        logger.warn({ err }, 'search history write failed')
      )
  }
  return runs
}
