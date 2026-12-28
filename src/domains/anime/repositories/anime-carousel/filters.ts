/**
 * SQL conditions that decide which anime may fill a carousel slide.
 *
 * @module domains/anime/repositories/anime-carousel/filters
 */
import { anime } from '@db/schemas/anime'
import { animeMedia } from '@db/schemas/anime-media'
import { animeGenre } from '@db/schemas/anime-taxonomy-relations'
import {
  CAROUSEL_POPULARITY_CAP,
  CAROUSEL_REQUIRED_MEDIA_TYPES,
} from '@anime/constants'
import { safeRating } from '@anime/repositories/anime-title-match'
import type { CarouselCriteria } from '@anime/types'
import { db } from '@db/client'
import { UNSAFE_ARTWORK_SRC_PATTERN } from '@media/utils/unsafe-artwork'
import { and, eq, gt, gte, inArray, lte, type SQL, sql } from 'drizzle-orm'

/**
 * One correlated `EXISTS` per required media type.
 *
 * @remarks
 * Replaces a `GROUP BY … HAVING count(distinct media_type)` over every media
 * row of those types: with the popularity filter driving the plan, each
 * candidate only probes the `(anime_id, media_type)` index.
 */
const hasRequiredMedia = (mediaTypes: readonly string[]): SQL[] =>
  mediaTypes.map(
    (mediaType) =>
      sql`EXISTS (
        SELECT 1 FROM ${animeMedia}
        WHERE ${animeMedia.animeId} = ${anime.malId}
        AND ${animeMedia.mediaType} = ${mediaType}
        AND ${animeMedia.src} !~ ${UNSAFE_ARTWORK_SRC_PATTERN}
      )`
  )

/**
 * Eligibility of the home carousel, optionally narrowed to a theme.
 *
 * @remarks
 * - Every required media type exists (one correlated `EXISTS` each).
 * - Parental floor `safe`: adult ratings never reach the home page.
 * - `popularityRank > 0`: `0` is the "unranked" sentinel and would otherwise
 *   sort as the #1 slide.
 * - `popularityRank <= CAROUSEL_POPULARITY_CAP`: only well-known titles.
 * - `criteria.genreId`: semi-join on `anime_genre` (indexed by genre).
 * - `criteria.years`: inclusive `year` range; open-ended without `to`.
 *
 * @param criteria - Theme of the draw; `{}` keeps the plain eligibility
 * @param requiredMedia - Media types every anime must have (default: the
 *   carousel's banner + clear logo; the spotlight asks for `clearart`)
 */
export const buildCarouselFilters = (
  criteria: CarouselCriteria = {},
  requiredMedia: readonly string[] = CAROUSEL_REQUIRED_MEDIA_TYPES
): SQL => {
  const { genreId, years } = criteria

  return and(
    ...hasRequiredMedia(requiredMedia),
    safeRating(),
    gt(anime.popularityRank, 0),
    lte(anime.popularityRank, CAROUSEL_POPULARITY_CAP),
    genreId === undefined
      ? undefined
      : inArray(
          anime.malId,
          db
            .select({ animeId: animeGenre.animeId })
            .from(animeGenre)
            .where(eq(animeGenre.genreId, genreId))
        ),
    years ? gte(anime.year, years.from) : undefined,
    years?.to === undefined ? undefined : lte(anime.year, years.to)
  ) as SQL
}
