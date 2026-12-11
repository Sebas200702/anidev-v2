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
import {
  and,
  countDistinct,
  eq,
  gt,
  gte,
  inArray,
  lte,
  type SQL,
} from 'drizzle-orm'

/** Ids of anime that have every media type a slide needs. */
const selectAnimeWithRequiredMedia = (mediaTypes: readonly string[]) =>
  db
    .select({ animeId: animeMedia.animeId })
    .from(animeMedia)
    .where(inArray(animeMedia.mediaType, [...mediaTypes]))
    .groupBy(animeMedia.animeId)
    .having(eq(countDistinct(animeMedia.mediaType), mediaTypes.length))

/**
 * Eligibility of the home carousel, optionally narrowed to a theme.
 *
 * @remarks
 * - Every required media type exists (set-based `GROUP BY … HAVING`).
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
    inArray(anime.malId, selectAnimeWithRequiredMedia(requiredMedia)),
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
