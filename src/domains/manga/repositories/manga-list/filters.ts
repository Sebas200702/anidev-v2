/**
 * SQL filter builders for paginated printed-media (manga) list queries.
 *
 * @module domains/manga/repositories/manga-list/filters
 */
import { db } from '@db/client'
import { manga, mangaTitleSynonym } from '@db/schemas/manga'
import {
  mangaGenre,
  mangaTheme,
  mangaDemographic,
} from '@db/schemas/manga-relations'
import {
  demographic as demographicTable,
  genre as genreTable,
  theme as themeTable,
} from '@db/schemas/anime-taxonomy'
import { ADULT_MANGA_GENRES } from '@manga/constants'
import { containsLike } from '@shared/utils/string'
import {
  and,
  eq,
  gte,
  inArray,
  lte,
  notExists,
  sql,
  type SQL,
} from 'drizzle-orm'
import type { MangaFilters } from '@manga/types'
import { buildMangaProducerConditions } from './producer-scope'

/**
 * Builds SQL filter clauses for manga list queries.
 *
 * @param filters - Normalized {@link MangaFilters} (minus pagination is fine; pagination ignored)
 * @returns Array of Drizzle `SQL` fragments combined with `AND`
 */
export const buildMangaListConditions = (
  filters: Omit<MangaFilters, 'page' | 'limit'>
): SQL[] => {
  const conditions: SQL[] = []

  // Parental floor: exclude adult genres unless explicitly `full`. Fail-closed —
  // an unset variant is treated as `safe`. Works with no genre rows are kept.
  // `NOT EXISTS` (anti-join) instead of `NOT IN`: a search then probes only
  // its candidate ids instead of scanning every work against the adult set.
  if (filters.parentalVariant !== 'full') {
    conditions.push(
      notExists(
        db
          .select({ one: sql`1` })
          .from(mangaGenre)
          .innerJoin(genreTable, eq(genreTable.malId, mangaGenre.genreId))
          .where(
            and(
              eq(mangaGenre.mangaId, manga.malId),
              inArray(genreTable.name, [...ADULT_MANGA_GENRES])
            )
          )
      )
    )
  }

  conditions.push(...buildMangaProducerConditions(filters))

  if (filters.type?.length) {
    conditions.push(inArray(manga.type, filters.type))
  }
  if (filters.genre?.length) {
    conditions.push(
      inArray(
        manga.malId,
        db
          .select({ id: mangaGenre.mangaId })
          .from(mangaGenre)
          .innerJoin(genreTable, eq(genreTable.malId, mangaGenre.genreId))
          .where(inArray(genreTable.name, filters.genre))
      )
    )
  }
  if (filters.theme?.length) {
    conditions.push(
      inArray(
        manga.malId,
        db
          .select({ id: mangaTheme.mangaId })
          .from(mangaTheme)
          .innerJoin(themeTable, eq(themeTable.malId, mangaTheme.themeId))
          .where(inArray(themeTable.name, filters.theme))
      )
    )
  }
  if (filters.demographic?.length) {
    conditions.push(
      inArray(
        manga.malId,
        db
          .select({ id: mangaDemographic.mangaId })
          .from(mangaDemographic)
          .innerJoin(
            demographicTable,
            eq(demographicTable.malId, mangaDemographic.demographicId)
          )
          .where(inArray(demographicTable.name, filters.demographic))
      )
    )
  }
  if (filters.status?.length) {
    conditions.push(inArray(manga.status, filters.status))
  }
  if (filters.year !== undefined) {
    conditions.push(eq(manga.year, filters.year))
  }
  const { yearFrom, yearTo } = filters
  if (yearFrom) conditions.push(gte(manga.year, yearFrom))
  if (yearTo) conditions.push(lte(manga.year, yearTo))
  if (filters.scoreMin !== undefined) {
    conditions.push(
      sql`${manga.score} IS NOT NULL AND ${manga.score} >= ${filters.scoreMin}`
    )
  }
  if (filters.scoreMax !== undefined) {
    conditions.push(
      sql`${manga.score} IS NOT NULL AND ${manga.score} <= ${filters.scoreMax}`
    )
  }
  if (filters.query?.trim()) {
    const term = containsLike(filters.query.trim())
    // `mal_id IN (… UNION …)` keeps each branch on its own trigram index; an
    // OR across the columns and the synonym subquery scanned every work.
    conditions.push(sql`${manga.malId} IN (
      SELECT ${manga.malId} FROM ${manga}
      WHERE ${manga.title} ILIKE ${term}
        OR ${manga.titleEnglish} ILIKE ${term}
        OR ${manga.titleJapanese} ILIKE ${term}
      UNION
      SELECT ${mangaTitleSynonym.mangaId} FROM ${mangaTitleSynonym}
      WHERE ${mangaTitleSynonym.title} ILIKE ${term}
    )`)
  }

  return conditions
}
