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
import {
  demographic as demographicTable,
  genre as genreTable,
} from '@db/schemas/anime-taxonomy'
import { animeDemographic } from '@db/schemas/anime-taxonomy-relations'
import { animeProducer } from '@db/schemas/anime-entity-relations'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { eq, gte, inArray, lte, sql, type SQL } from 'drizzle-orm'
import type { AnimeListFilterParams } from './filters.types'

export type { AnimeListFilterParams } from './filters.types'

/**
 * EXISTS filters on the demographic and producer link tables.
 *
 * @remarks
 * EXISTS, not a join: an anime tagged twice must not be listed twice.
 */
const buildRelationFilters = (
  demographic: AnimeListFilterParams['demographic'],
  producer: AnimeListFilterParams['producer'],
  producerRole: AnimeListFilterParams['producerRole']
): SQL[] => {
  const filters: SQL[] = []

  if (demographic?.length) {
    filters.push(
      sql`EXISTS (
        SELECT 1 FROM ${animeDemographic}
        JOIN ${demographicTable}
          ON ${demographicTable.malId} = ${animeDemographic.demographicId}
        WHERE ${animeDemographic.animeId} = ${anime.malId}
        AND ${inArray(demographicTable.name, demographic)}
      )`
    )
  }

  if (producer?.length) {
    filters.push(
      sql`EXISTS (
        SELECT 1 FROM ${animeProducer}
        WHERE ${animeProducer.animeId} = ${anime.malId}
        AND ${inArray(animeProducer.producerId, producer)}
        ${producerRole ? sql`AND ${animeProducer.role} = ${producerRole}` : sql``}
      )`
    )
  }

  return filters
}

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
 * | `genre` | `genre.name` via joins | `IN` on genre names |
 * | `query` | `title`, `title_english`, `title_japanese` | normalized `LIKE` (spaces stripped, lowercased) |
 *
 * @see {@link mapAnimeFilters}
 * @see {@link animeListRepository.getAnimeList}
 */
export const buildAnimeListFilters = ({
  genre,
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

  if (genre?.length) {
    filters.push(inArray(genreTable.name, genre))
  }

  filters.push(...buildRelationFilters(demographic, producer, producerRole))

  if (query?.trim()) {
    // Ranking by similarity happens in the sort builder (relevance sort).
    filters.push(animeTitleMatch(query))
  }

  return filters
}
