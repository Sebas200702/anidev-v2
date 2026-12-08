/**
 * SQL conditions that decide which anime may fill a carousel slide.
 *
 * @module domains/anime/repositories/anime-carousel/filters
 */
import { anime } from '@db/schemas/anime'
import { animeMedia } from '@db/schemas/anime-media'
import { CAROUSEL_REQUIRED_MEDIA_TYPES } from '@anime/constants'
import { safeRating } from '@anime/repositories/anime-title-match'
import { db } from '@db/client'
import { and, countDistinct, eq, gt, inArray, type SQL } from 'drizzle-orm'

/**
 * Eligibility of the home carousel.
 *
 * @remarks
 * - Every required media type exists (set-based `GROUP BY … HAVING`).
 * - Parental floor `safe`: adult ratings never reach the home page.
 * - `popularityRank > 0`: `0` is the "unranked" sentinel and would otherwise
 *   sort as the #1 slide.
 */
export const buildCarouselFilters = (): SQL => {
  const eligibleIds = db
    .select({ animeId: animeMedia.animeId })
    .from(animeMedia)
    .where(inArray(animeMedia.mediaType, [...CAROUSEL_REQUIRED_MEDIA_TYPES]))
    .groupBy(animeMedia.animeId)
    .having(
      eq(
        countDistinct(animeMedia.mediaType),
        CAROUSEL_REQUIRED_MEDIA_TYPES.length
      )
    )

  return and(
    inArray(anime.malId, eligibleIds),
    safeRating(),
    gt(anime.popularityRank, 0)
  ) as SQL
}
