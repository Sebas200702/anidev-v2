/**
 * SQL filter builders for paginated anime list queries.
 *
 * @module domains/anime/repositories/anime-list/filters
 * @remarks
 * Pure builder translating normalized {@link AnimeFilters} (minus pagination) into Drizzle `SQL`
 * fragments combined with `AND` by {@link animeListRepository}.
 */
import { anime } from '@db/schemas/anime'
import { animeTitleMatch } from '@anime/repositories/anime-title-match'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { eq, gte, inArray, lte, type SQL } from 'drizzle-orm'
import type { AnimeListFilterParams } from './filters.types'
import { buildRelationFilters } from './relation-filters'

export type { AnimeListFilterParams } from './filters.types'

/**
 * Builds SQL filter clauses for anime list queries.
 *
 * @param filterParams - Normalized filter values excluding `page` / `limit`
 * @returns Array of Drizzle `SQL` fragments combined with `AND`
 *
 * @remarks
 * | Filter | Column(s) | Behavior |
 * |--------|-----------|----------|
 * | `year` | `anime.year` | equality |
 * | `yearFrom` / `yearTo` | `anime.year` | inclusive range |
 * | `status` | `anime.status` | `IN` |
 * | `rating` | `anime.rating` | `IN` |
 * | `type` | `anime.type` | `IN` |
 * | `genreIds` | `anime_genre.genre_id` | `EXISTS` on ids resolved from `genre` names (ANY of them) |
 * | `query` | `title`, `title_english`, `title_japanese` | normalized `LIKE` (spaces stripped, lowercased) |
 *
 * @see {@link mapAnimeFilters}
 * @see {@link animeListRepository.getAnimeList}
 */
export const buildAnimeListFilters = ({
  genreIds,
  demographic,
  status,
  rating,
  type,
  year,
  yearFrom,
  yearTo,
  query,
  season,
  scoreMin,
  scoreMax,
  producer,
  producerRole,
  parentalVariant,
}: AnimeListFilterParams): SQL[] => {
  const filters: SQL[] = []

  // Parental floor: exclude adult ratings/genres unless explicitly `full`.
  // Fail-closed — an unset variant is treated as `safe`.
  if (parentalVariant !== 'full') {
    filters.push(safeAnimeFloor(anime.malId, anime.rating))
  }

  if (year) {
    filters.push(eq(anime.year, year))
  }

  if (yearFrom) filters.push(gte(anime.year, yearFrom))
  if (yearTo) filters.push(lte(anime.year, yearTo))

  if (season) {
    filters.push(eq(anime.season, season))
  }

  if (scoreMin !== undefined) {
    filters.push(gte(anime.score, scoreMin))
  }

  if (scoreMax !== undefined) {
    filters.push(lte(anime.score, scoreMax))
  }

  if (status?.length) {
    filters.push(inArray(anime.status, status))
  }

  if (rating?.length) {
    filters.push(inArray(anime.rating, rating))
  }

  if (type?.length) {
    filters.push(inArray(anime.type, type))
  }

  filters.push(
    ...buildRelationFilters(genreIds, demographic, producer, producerRole)
  )

  if (query?.trim()) {
    // Ranking by similarity happens in the sort builder (relevance sort).
    filters.push(animeTitleMatch(query))
  }

  return filters
}
