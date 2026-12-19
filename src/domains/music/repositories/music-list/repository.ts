/**
 * Data access for paginated music list queries.
 *
 * @module domains/music/repositories/music-list/repository
 */
import { db } from '@db/client'
import { music } from '@db/schemas/music'
import { wrapDb } from '@shared/errors/db-errors'
import type { MusicDB, MusicListFilters } from '@music/types'
import { and, count, getTableColumns, sql } from 'drizzle-orm'
import { playableTrackFilter } from '@music/repositories/system-playlist-tracks/playable'
import { buildMusicListFilters } from './filters'
import { buildMusicListSort } from './sort'
import type { MusicListFilterParams } from './types'

/**
 * Repository for querying filtered and paginated music lists.
 *
 * @remarks
 * **Table:** `music`
 *
 * **SQL:** `SELECT *` with `LIMIT` / `OFFSET`; count uses `count()`. Searches
 * rank the closest title first ({@link buildMusicListSort}).
 *
 * @see {@link musicListService}
 * @see {@link mapMusicListToCards}
 */
export const musicListRepository = {
  /**
   * Loads a paginated music list matching the provided filters.
   *
   * @param filters - {@link MusicListFilters} including `page`, `limit`, and facets
   * @returns {@link MusicDB} rows for the current page
   *
   * @throws {DbError} On database failure
   *
   * @example
   * ```typescript
   * const rows = await musicListRepository.getMusicList({
   *   page: 1, limit: 20, type: 'OP',
   * })
   * ```
   */
  async getMusicList({
    page,
    limit,
    ...filterParams
  }: MusicListFilters): Promise<(MusicDB & { isPlayable: boolean })[]> {
    return wrapDb(
      'getMusicList',
      { page, limit, ...filterParams },
      async () => {
        const whereConditions = buildMusicListFilters(filterParams)

        return await db
          .select({
            ...getTableColumns(music),
            // Whether the song has a theme version (its files resolve from it).
            isPlayable: sql<boolean>`${playableTrackFilter()}`,
          })
          .from(music)
          .where(
            whereConditions.length > 0 ? and(...whereConditions) : undefined
          )
          // Unique `id` last: LIMIT/OFFSET pages must not shuffle.
          .orderBy(...buildMusicListSort(filterParams))
          .limit(limit)
          .offset((page - 1) * limit)
      }
    )
  },

  /**
   * Counts music rows matching the provided filters.
   *
   * @param filterParams - Filters without pagination
   * @returns Total matching count (`0` when none)
   *
   * @throws {DbError} On database failure
   */
  async getMusicListCount(
    filterParams: MusicListFilterParams
  ): Promise<number> {
    return wrapDb('getMusicListCount', filterParams, async () => {
      const whereConditions = buildMusicListFilters(filterParams)

      const [result] = await db
        .select({ count: count() })
        .from(music)
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)

      return result?.count ?? 0
    })
  },
}
