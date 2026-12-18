/**
 * Data access and filter builders for paginated anime list queries.
 *
 * @module domains/anime/repositories/anime-list/repository
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { genre as genreTable } from '@db/schemas/anime-taxonomy'
import { ADULT_GENRES } from '@anime/constants'
import { dbError } from '@shared/errors/db-errors'
import type { AnimeCardRow, AnimeFilters } from '@anime/types'
import { buildAnimeListFilters, type AnimeListFilterParams } from './filters'
import { relevanceColumns } from './relevance'
import { buildAnimeListSort } from './sort'
import { and, count, inArray } from 'drizzle-orm'

// buildAnimeListFilters and AnimeListFilterParams are re-exported via the barrel
// at `@anime/repositories`. Import them from there or from
// `@anime/repositories/anime-list-filters` directly.

/**
 * Columns {@link mapAnimeCard} reads; the long `synopsis`/`background` text
 * is never selected for list pages (~80% of a row's bytes).
 */
const ANIME_CARD_COLUMNS = {
  malId: anime.malId,
  title: anime.title,
  titleEnglish: anime.titleEnglish,
  titleJapanese: anime.titleJapanese,
  score: anime.score,
  type: anime.type,
  status: anime.status,
  year: anime.year,
  season: anime.season,
  episodes: anime.episodes,
  rank: anime.rank,
}

/**
 * Whether the safe floor already excludes everything the genre filter keeps.
 *
 * @remarks
 * Every anime tagged with an {@link ADULT_GENRES} genre is flagged adult, so
 * when all requested genres are such genres the safe list is empty. Without
 * this the planner walks the score index looking for rows that never come
 * (`Hentai`: 1.2 → 35 ms for an empty page). An unset variant is `safe`.
 */
const isEmptyUnderSafeFloor = ({
  genre,
  parentalVariant,
}: AnimeListFilterParams): boolean =>
  parentalVariant !== 'full' &&
  !!genre?.length &&
  genre.every((name) => (ADULT_GENRES as readonly string[]).includes(name))

/**
 * Resolves the requested genre names to `genre` ids.
 *
 * @remarks
 * A separate lookup on the tiny `genre` table keeps the ids literal in the
 * list query, so the planner walks the sort index and probes `anime_genre`
 * per row (a name subquery made it aggregate the whole genre first).
 */
const withGenreIds = async (
  params: AnimeListFilterParams
): Promise<AnimeListFilterParams> => {
  if (!params.genre?.length) return params
  const rows = await db
    .select({ malId: genreTable.malId })
    .from(genreTable)
    .where(inArray(genreTable.name, params.genre))
  return { ...params, genreIds: rows.map(({ malId }) => malId) }
}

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
    try {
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
    } catch (error) {
      throw dbError('[GET_ANIME_LIST]', {}, error)
    }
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
    try {
      if (isEmptyUnderSafeFloor(filterParams)) return 0
      const whereConditions = buildAnimeListFilters(
        await withGenreIds(filterParams)
      )

      const result = await db
        .select({ count: count() })
        .from(anime)
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)

      return result[0]?.count ?? 0
    } catch (error) {
      throw dbError('[GET_ANIME_LIST_COUNT]', {}, error)
    }
  },
}
