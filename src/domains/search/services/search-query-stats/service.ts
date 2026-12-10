/**
 * Application service for the anonymous search-query counter.
 *
 * @module domains/search/services/search-query-stats/service
 * @remarks
 * Best-effort: a counter failure must never break a search page, so it is
 * logged and reported as `0` runs — which keeps the page `noindex` (fail
 * closed) instead of indexing something the counter could not vouch for.
 */
import { logger } from '@utils/logger-util'
import {
  SEARCH_QUERY_MIN_RUNS,
  SEARCH_STATS_PATH_MAX_LENGTH,
} from '@search/constants'
import { searchQueryStatsRepository } from '@search/repositories/search-query-stats'

/**
 * Records search executions and reads how often a path ran.
 *
 * @remarks Failures are logged and read as `0` runs (fail closed).
 */
export const searchQueryStatsService = {
  /**
   * Counts one execution of a canonical search path.
   *
   * @returns Runs after this execution; `0` when skipped or on failure
   */
  async record(path: string): Promise<number> {
    if (path.length > SEARCH_STATS_PATH_MAX_LENGTH) return 0
    try {
      return await searchQueryStatsRepository.increment(path)
    } catch (error) {
      logger.warn(
        { err: error, path },
        'search query stats record failed (best-effort)'
      )
      return 0
    }
  },

  /**
   * Reads the run count without counting an execution.
   *
   * @returns Runs so far; `0` when unknown or on failure
   */
  async getRuns(path: string): Promise<number> {
    if (path.length > SEARCH_STATS_PATH_MAX_LENGTH) return 0
    try {
      return await searchQueryStatsRepository.getRuns(path)
    } catch (error) {
      logger.warn(
        { err: error, path },
        'search query stats read failed (best-effort)'
      )
      return 0
    }
  },

  /** Whether a run count is enough for a free-text search to be indexed. */
  isEstablished(runs: number): boolean {
    return runs >= SEARCH_QUERY_MIN_RUNS
  },
}
