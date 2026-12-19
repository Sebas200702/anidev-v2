/**
 * Data access for the anonymous search-query counter.
 *
 * @module domains/search/repositories/search-query-stats/repository
 */
import { db } from '@db/client'
import { searchQueryStats } from '@db/schemas/search-query-stats'
import { wrapDb } from '@shared/errors/db-errors'
import { and, desc, eq, gte, like, sql } from 'drizzle-orm'

/**
 * Upserts and reads the anonymous per-path search execution counter.
 *
 * @remarks Every query wraps failures with {@link wrapDb}.
 */
export const searchQueryStatsRepository = {
  /**
   * Counts one execution of `path` (insert or atomic `runs + 1`).
   *
   * @returns The run count after this execution
   * @throws {InfraError} On database failure (`[INCREMENT_SEARCH_QUERY_STATS]`)
   */
  async increment(path: string): Promise<number> {
    return wrapDb('[INCREMENT_SEARCH_QUERY_STATS]', { path }, async () => {
      const [row] = await db
        .insert(searchQueryStats)
        .values({ path })
        .onConflictDoUpdate({
          target: searchQueryStats.path,
          set: {
            runs: sql`${searchQueryStats.runs} + 1`,
            lastSeenAt: sql`now()`,
          },
        })
        .returning({ runs: searchQueryStats.runs })
      return row?.runs ?? 0
    })
  },

  /**
   * Reads the run count of `path` without counting a new execution.
   *
   * @returns The run count, `0` when the path was never executed
   * @throws {InfraError} On database failure (`[GET_SEARCH_QUERY_RUNS]`)
   */
  async getRuns(path: string): Promise<number> {
    return wrapDb('[GET_SEARCH_QUERY_RUNS]', { path }, async () => {
      const [row] = await db
        .select({ runs: searchQueryStats.runs })
        .from(searchQueryStats)
        .where(eq(searchQueryStats.path, path))
        .limit(1)
      return row?.runs ?? 0
    })
  },

  /**
   * Text searches (paths with a `q-` segment) run at least `minRuns` times
   * and last run after `since`, most run first.
   *
   * @throws {InfraError} On database failure (`[LIST_TRENDING_SEARCHES]`)
   */
  async listTopSince({
    since,
    minRuns,
    limit,
  }: {
    since: Date
    minRuns: number
    limit: number
  }): Promise<{ path: string; runs: number }[]> {
    return wrapDb('[LIST_TRENDING_SEARCHES]', { since, minRuns }, async () => {
      return await db
        .select({ path: searchQueryStats.path, runs: searchQueryStats.runs })
        .from(searchQueryStats)
        .where(
          and(
            gte(searchQueryStats.lastSeenAt, since),
            gte(searchQueryStats.runs, minRuns),
            like(searchQueryStats.path, '/search/%/q-%')
          )
        )
        .orderBy(desc(searchQueryStats.runs), desc(searchQueryStats.lastSeenAt))
        .limit(limit)
    })
  },
}
