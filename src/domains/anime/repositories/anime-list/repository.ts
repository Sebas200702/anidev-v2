/**
 * Data access and filter builders for paginated anime list queries.
 *
 * @module domains/anime/repositories/anime-list/repository
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { wrapDb } from '@shared/errors/db-errors'
import type { AnimeCardRow, AnimeFilters } from '@anime/types'
import { buildAnimeListFilters, type AnimeListFilterParams } from './filters'
import {
  ANIME_CARD_COLUMNS,
  isEmptyUnderSafeFloor,
  withGenreIds,
} from './list-helpers'
import { relevanceColumns } from './relevance'
import { buildAnimeListSort } from './sort'
import { and, count } from 'drizzle-orm'

// buildAnimeListFilters and AnimeListFilterParams are re-exported via the barrel
// at `@anime/repositories`. Import them from there or from
// `@anime/repositories/anime-list-filters` directly.

/**
 * Repository for querying filtered and paginated anime lists.
 *
 * @remarks
 * **Tables:** `anime`; the genre filter resolves names on `genre`, then
 * probes `anime_genre` with `EXISTS` (no joins, no `DISTINCT`).
 *
 * **SQL:** `SELECT` the card columns only, with `LIMIT` / `OFFSET`; count uses `count(*)`.
 *
 * **Empty vs null:** List methods return `[]` or `0`; never `null`/`undefined` totals.
 *
 * @see {@link animeListService}
 * @see {@link mapAnimeListToCards}
 */
export const animeListRepository = {
  /**
   * Loads a paginated anime list matching the provided filters.
   *
   * @param filters - {@link AnimeFilters} including `page`, `limit`, and facets
   * @returns {@link AnimeCardRow} rows (card columns only) for the current page
   *
   * @throws {InfraError} On database failure (`[GET_ANIME_LIST]`)
   *
   * @example
   * ```typescript
   * const rows = await animeListRepository.getAnimeList({
   *   page: 1, limit: 20, genre: ['Action'],
   * })
   * ```
   */
  async getAnimeList({
    page,
    limit,
    ...filterParams
  }: AnimeFilters): Promise<AnimeCardRow[]> {
    return wrapDb('[GET_ANIME_LIST]', {}, async () => {
      if (isEmptyUnderSafeFloor(filterParams)) return []
      const whereConditions = buildAnimeListFilters(
        await withGenreIds(filterParams)
      )

      // Relevance ranks by match tier, members, similarity and title length,
      // selected as aliases (nulls when not ranking).
      const query = filterParams.query?.trim()
      const useRelevance = filterParams.sort === 'relevance' && !!query
      const selection = {
        anime: ANIME_CARD_COLUMNS,
        ...relevanceColumns(useRelevance ? query : undefined),
      }

      const result = await db
        .select(selection)
        .from(anime)
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
        .orderBy(...buildAnimeListSort(filterParams))
        .limit(limit)
        .offset((page - 1) * limit)

      return result.map(({ anime: animeRow }) => animeRow)
    })
  },

  /**
   * Counts anime rows matching the provided filters.
   *
   * @param filterParams - Filters without pagination
   * @returns Total matching anime count (`0` when none)
   *
   * @throws {InfraError} On database failure (`[GET_ANIME_LIST_COUNT]`)
   */
  async getAnimeListCount(
    filterParams: AnimeListFilterParams
  ): Promise<number> {
    return wrapDb('[GET_ANIME_LIST_COUNT]', {}, async () => {
      if (isEmptyUnderSafeFloor(filterParams)) return 0
      const whereConditions = buildAnimeListFilters(
        await withGenreIds(filterParams)
      )

      const result = await db
        .select({ count: count() })
        .from(anime)
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)

      return result[0]?.count ?? 0
    })
  },
}
