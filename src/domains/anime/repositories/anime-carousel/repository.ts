/**
 * Drizzle repository for featured-anime carousel rows.
 *
 * @module domains/anime/repositories/anime-carousel/repository
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import type { AnimeDB, CarouselCriteria } from '@anime/types'
import { dbError } from '@shared/errors/db-errors'
import { asc } from 'drizzle-orm'
import { buildCarouselFilters } from './filters'

/**
 * Reads the anime eligible for the home carousel.
 *
 * @remarks
 * A slide needs **both** a banner and a clear logo, so eligibility is decided
 * set-based in a single query (`GROUP BY` + `HAVING COUNT(DISTINCT)`) over the
 * indexed `(anime_id, media_type)` columns, ordered by popularity. Adult
 * ratings and unranked (`0`) rows are excluded, and the draw's theme (genre,
 * years) narrows the set, see {@link buildCarouselFilters}.
 *
 * @see {@link animeCarouselService}
 */
export const animeCarouselRepository = {
  /**
   * Returns the most popular anime that have every required media asset.
   *
   * @param limit - Maximum number of rows
   * @param criteria - Optional theme (genre and/or year window)
   * @param requiredMedia - Media types each anime must have (filters default)
   * @returns Anime rows ordered by ascending popularity rank (best first)
   *
   * @throws {InfraError} On query failure (`DB_ERROR`)
   *
   * @example
   * ```typescript
   * const rows = await animeCarouselRepository.getPopularWithMedia(24, {
   *   genreId: 22,
   *   years: { from: 2013, to: 2019 },
   * })
   * ```
   */
  async getPopularWithMedia(
    limit: number,
    criteria: CarouselCriteria = {},
    requiredMedia?: readonly string[]
  ): Promise<AnimeDB[]> {
    try {
      return await db
        .select()
        .from(anime)
        .where(buildCarouselFilters(criteria, requiredMedia))
        .orderBy(asc(anime.popularityRank))
        .limit(limit)
    } catch (error) {
      throw dbError(
        '[GET_POPULAR_WITH_MEDIA]',
        { limit, criteria, requiredMedia },
        error
      )
    }
  },
}
