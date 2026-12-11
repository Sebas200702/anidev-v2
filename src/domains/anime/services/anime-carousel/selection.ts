/**
 * Pure helpers that make the home carousel different on every reload.
 *
 * @module domains/anime/services/anime-carousel/selection
 * @remarks
 * A draw picks a theme (one popular genre, optionally narrowed to a
 * broadcast-year window), and the slides are a random sample of that
 * theme's pool. `random` is injected (defaults to `Math.random`) so tests
 * drive every branch deterministically.
 *
 * @see {@link animeCarouselService}
 */
import {
  CAROUSEL_GENRE_POOL,
  CAROUSEL_YEAR_FILTER_CHANCE,
  CAROUSEL_YEAR_WINDOWS,
} from '@anime/constants'
import type { CarouselCriteria, CarouselTheme } from '@anime/types'
import { pickOne, type RandomSource } from '@utils/random'

/**
 * Draws the theme of one carousel render.
 *
 * @param random - Uniform source (one call for the genre, one for the coin,
 * one more for the window when the coin lands)
 * @returns Always a genre; a year window with
 * {@link CAROUSEL_YEAR_FILTER_CHANCE} probability
 */
export const pickCarouselCriteria = (
  random: RandomSource = Math.random
): CarouselCriteria => {
  const genreId = pickOne(CAROUSEL_GENRE_POOL, random).id
  if (random() >= CAROUSEL_YEAR_FILTER_CHANCE) return { genreId }

  return { genreId, years: { ...pickOne(CAROUSEL_YEAR_WINDOWS, random) } }
}

/**
 * Fallback chain for a theme too thin to fill the carousel.
 *
 * @returns The theme, then without years, then without genre, skipping
 * steps that would repeat the previous query
 */
export const relaxCarouselCriteria = (
  criteria: CarouselCriteria
): CarouselCriteria[] => {
  const chain: CarouselCriteria[] = [criteria]
  if (criteria.years) chain.push({ genreId: criteria.genreId })
  if (criteria.genreId !== undefined) chain.push({})
  return chain
}

/**
 * Describes the criteria a pool was actually built with, for the kicker.
 *
 * @returns The genre's display name (when it is one of the pooled genres)
 * and the year window; `{}` for the plain popularity fallback
 */
export const toCarouselTheme = ({
  genreId,
  years,
}: CarouselCriteria): CarouselTheme => {
  const genre = CAROUSEL_GENRE_POOL.find(({ id }) => id === genreId)?.name
  return {
    ...(genre ? { genre } : {}),
    ...(years ? { years: { ...years } } : {}),
  }
}
