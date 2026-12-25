/**
 * Data access for the sitemap segments.
 *
 * @module domains/seo/repositories/sitemap/repository
 * @remarks
 * Only content that passes the default (`safe`) parental floor is listed:
 * anime with an adult rating and adult genres never reach a sitemap. Anime
 * pages also need {@link SITEMAP_ANIME_MIN_MEMBERS}; genre pages do not.
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeGenre } from '@db/schemas/anime-taxonomy-relations'
import { genre } from '@db/schemas/anime-taxonomy'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { ADULT_MANGA_GENRES } from '@manga/constants'
import { SITEMAP_ANIME_MIN_MEMBERS } from '@seo/constants'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, count, eq, gte, notInArray } from 'drizzle-orm'
import type { SitemapAnimeRow } from './types'

const safeAnime = safeAnimeFloor(anime.malId, anime.rating)

/** One predicate for the count and the pages, so they never disagree. */
const listedAnime = and(
  safeAnime,
  gte(anime.members, SITEMAP_ANIME_MIN_MEMBERS)
)

/** Repository of the rows behind each sitemap segment. */
export const sitemapRepository = {
  /**
   * Counts the anime eligible for the sitemap.
   *
   * @returns Number of listed anime
   * @throws {InfraError} On database failure
   */
  async countAnime(): Promise<number> {
    return wrapDb('[COUNT_SITEMAP_ANIME]', {}, async () => {
      const rows = await db
        .select({ value: count() })
        .from(anime)
        .where(listedAnime)
      return rows[0]?.value ?? 0
    })
  },

  /**
   * Loads one page of eligible anime, ordered by MAL id.
   *
   * @param offset - Rows to skip
   * @param limit - Page size
   * @returns `{ malId, title }` rows
   * @throws {InfraError} On database failure
   */
  async getAnimePage(
    offset: number,
    limit: number
  ): Promise<SitemapAnimeRow[]> {
    return wrapDb('[GET_SITEMAP_ANIME]', { offset, limit }, async () => {
      return await db
        .select({ malId: anime.malId, title: anime.title })
        .from(anime)
        .where(listedAnime)
        .orderBy(asc(anime.malId))
        .limit(limit)
        .offset(offset)
    })
  },

  /**
   * Loads the genre names that can be browsed: no adult genres, and only genres with results.
   *
   * @returns Names of the genres that have at least one safe anime, A–Z
   * @throws {InfraError} On database failure
   */
  async getGenreNames(): Promise<string[]> {
    return wrapDb('[GET_SITEMAP_GENRES]', {}, async () => {
      // DISTINCT: the same genre name can be stored under several ids.
      // Inner joins: a genre page with no (safe) anime would be an empty,
      // unindexable URL, so only genres with at least one result are listed.
      const rows = await db
        .selectDistinct({ name: genre.name })
        .from(genre)
        .innerJoin(animeGenre, eq(animeGenre.genreId, genre.malId))
        .innerJoin(anime, eq(anime.malId, animeGenre.animeId))
        .where(and(notInArray(genre.name, [...ADULT_MANGA_GENRES]), safeAnime))
        .orderBy(asc(genre.name))
      return rows.map(({ name }) => name)
    })
  },
}
