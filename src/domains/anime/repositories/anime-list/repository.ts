/**
 * Data access and filter builders for paginated anime list queries.
 *
 * @module domains/anime/repositories/anime-list/repository
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeGenre } from '@db/schemas/anime-relations'
import { genre as genreTable } from '@db/schemas/anime-taxonomy'
import { dbError } from '@shared/errors/db-errors'
import type { AnimeDB, AnimeFilters } from '@anime/types'
import { RELEVANCE_RANK_ALIAS } from '@anime/constants'
import { buildAnimeListFilters, type AnimeListFilterParams } from './filters'
import { buildAnimeListSort, relevanceRankExpr } from './sort'
import { and, countDistinct, eq, sql } from 'drizzle-orm'
import type { PgSelect } from 'drizzle-orm/pg-core'

// buildAnimeListFilters and AnimeListFilterParams are re-exported via the barrel
// at `@anime/repositories`. Import them from there or from
// `@anime/repositories/anime-list-filters` directly.

/** Adds the `anime_genre` → `genre` joins that the genre filter needs. */
const withGenreJoins = <T extends PgSelect>(query: T) =>
  query
    .leftJoin(animeGenre, eq(animeGenre.animeId, anime.malId))
    .leftJoin(genreTable, eq(genreTable.malId, animeGenre.genreId))

/**
 * Repository for querying filtered and paginated anime lists.
 *
 * @remarks
 * **Tables:** `anime`; LEFT JOIN `anime_genre` / `genre` only with a genre filter
 *
 * **SQL:** `SELECT DISTINCT anime.*` with `LIMIT` / `OFFSET`; count uses
 * `countDistinct(anime.mal_id)`.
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
   * @returns Distinct {@link AnimeDB} rows for the current page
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
  }: AnimeFilters): Promise<AnimeDB[]> {
    try {
      const whereConditions = buildAnimeListFilters(filterParams)

      // Relevance sort ranks by trigram similarity; SELECT DISTINCT requires that
      // ORDER BY expression in the select list, so it is selected as an alias.
      // Keep a stable select shape (null alias when not ranking) for typing.
      const query = filterParams.query?.trim()
      const useRelevance = filterParams.sort === 'relevance' && !!query
      const selection = {
        anime,
        [RELEVANCE_RANK_ALIAS]:
          useRelevance && query
            ? relevanceRankExpr(query)
            : sql`null`.as(RELEVANCE_RANK_ALIAS),
      }

      // Genre rows multiply anime rows, so the joins (and the DISTINCT that
      // collapses them) only run when a genre filter needs them.
      const hasGenreFilter = !!filterParams.genre?.length
      const base = hasGenreFilter
        ? db.selectDistinct(selection)
        : db.select(selection)
      const joined = base.from(anime).$dynamic()
      const result = await (hasGenreFilter ? withGenreJoins(joined) : joined)
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
        .orderBy(...buildAnimeListSort(filterParams))
        .limit(limit)
        .offset((page - 1) * limit)

      return result.map(({ anime: animeRow }) => animeRow)
    } catch (error) {
      throw dbError('[GET_ANIME_LIST]', {}, error)
    }
  },

  /**
   * Counts distinct anime rows matching the provided filters.
   *
   * @param filterParams - Filters without pagination
   * @returns Total matching anime count (`0` when none)
   *
   * @throws {InfraError} On database failure (`[GET_ANIME_LIST_COUNT]`)
   */
  async getAnimeListCount(
    filterParams: AnimeListFilterParams
  ): Promise<number> {
    try {
      const whereConditions = buildAnimeListFilters(filterParams)

      const counting = db
        .select({ count: countDistinct(anime.malId) })
        .from(anime)
        .$dynamic()
      const result = await (filterParams.genre?.length
        ? withGenreJoins(counting)
        : counting
      ).where(whereConditions.length > 0 ? and(...whereConditions) : undefined)

      return result[0]?.count ?? 0
    } catch (error) {
      throw dbError('[GET_ANIME_LIST_COUNT]', {}, error)
    }
  },
}
