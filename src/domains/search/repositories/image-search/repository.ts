/**
 * Data access for matching image-search candidates against the anime catalog.
 *
 * @module domains/search/repositories/image-search/repository
 */
import type { AnimeDB } from '@anime/types'
import { db } from '@db/client'
import { anime, animeTitleSynonym } from '@db/schemas/anime'
import { animeExternalIds } from '@db/schemas/anime-external'
import { dbError } from '@shared/errors/db-errors'
import { and, eq, getTableColumns, inArray, or, sql } from 'drizzle-orm'
import {
  bestSimilarity,
  fuzzyTitles,
  MIN_SIMILARITY,
  normalizeTitles,
  sqlStringList,
  trigramPrefilter,
} from './helpers'

const { isAdult: _isAdult, ...animeColumns } = getTableColumns(anime)

/**
 * Repository for resolving image-search identifiers and titles to safe
 * catalog anime rows.
 */
export const imageSearchRepository = {
  /**
   * Resolves AniList media IDs to non-adult catalog anime rows, preserving
   * the input `anilistIds` order.
   *
   * @param anilistIds - Ordered AniList media IDs from visual search
   * @returns Matching {@link AnimeDB} rows in input order
   * @throws {InfraError} On database failure (`[IMAGE_SEARCH_BY_ANILIST]`)
   */
  async findByAnilistIds(anilistIds: number[]): Promise<AnimeDB[]> {
    if (anilistIds.length === 0) return []

    try {
      const rows = await db
        .select({
          anime: animeColumns,
          anilistId: animeExternalIds.anilistId,
        })
        .from(anime)
        .innerJoin(animeExternalIds, eq(animeExternalIds.animeId, anime.malId))
        .where(
          and(
            inArray(animeExternalIds.anilistId, anilistIds),
            eq(anime.isAdult, false)
          )
        )

      const byAnilistId = new Map<number, AnimeDB>()
      for (const row of rows) {
        if (row.anilistId !== null) {
          byAnilistId.set(row.anilistId, row.anime)
        }
      }

      return anilistIds
        .map((id) => byAnilistId.get(id))
        .filter((row): row is AnimeDB => row !== undefined)
    } catch (error) {
      throw dbError(
        '[IMAGE_SEARCH_BY_ANILIST]',
        { count: anilistIds.length },
        error
      )
    }
  },

  /**
   * Finds non-adult catalog anime matching any of the candidate titles via
   * exact case-insensitive match (including synonyms), falling back to a
   * `pg_trgm` similarity search over every candidate title (max similarity
   * per anime, minimum {@link MIN_SIMILARITY}) when no exact match exists.
   * At most 8 titles are considered.
   *
   * @param titles - Candidate titles ordered by preference
   * @param limit - Maximum number of rows to return (default `10`)
   * @returns Matching {@link AnimeDB} rows
   * @throws {InfraError} On database failure (`[IMAGE_SEARCH_BY_TITLES]`)
   */
  async findByTitles(titles: string[], limit = 10): Promise<AnimeDB[]> {
    const normalized = normalizeTitles(titles)
    if (normalized.length === 0) return []

    const lowerTitles = [...new Set(normalized.map((t) => t.toLowerCase()))]
    const lowerList = sqlStringList(lowerTitles)

    try {
      const exactMatches = await db
        .select(animeColumns)
        .from(anime)
        .where(
          and(
            eq(anime.isAdult, false),
            or(
              inArray(sql`lower(${anime.titleJapanese})`, lowerTitles),
              inArray(sql`lower(${anime.title})`, lowerTitles),
              inArray(sql`lower(${anime.titleEnglish})`, lowerTitles),
              sql`EXISTS (SELECT 1 FROM ${animeTitleSynonym} s WHERE s.anime_id = ${anime.malId} AND lower(s.title) IN (${lowerList}))`
            )
          )
        )
        .orderBy(
          sql`CASE WHEN lower(${anime.titleJapanese}) IN (${lowerList}) THEN 0 ELSE 1 END`,
          sql`${anime.members} DESC NULLS LAST`
        )
        .limit(limit)

      if (exactMatches.length > 0) return exactMatches

      const fuzzy = fuzzyTitles(normalized)
      if (fuzzy.length === 0) return []

      const score = bestSimilarity(fuzzy)
      return await db
        .select(animeColumns)
        .from(anime)
        .where(
          and(
            eq(anime.isAdult, false),
            trigramPrefilter(fuzzy),
            sql`${score} >= ${MIN_SIMILARITY}`
          )
        )
        .orderBy(sql`${score} DESC`, sql`${anime.members} DESC NULLS LAST`)
        .limit(limit)
    } catch (error) {
      throw dbError('[IMAGE_SEARCH_BY_TITLES]', { count: titles.length }, error)
    }
  },
}
