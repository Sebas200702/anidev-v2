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

/** Source of uniform numbers in `[0, 1)`, like `Math.random`. */
export type RandomSource = () => number

/** Picks one element of a non-empty list. */
const pickOne = <T>(list: readonly T[], random: RandomSource): T =>
  list[Math.min(Math.floor(random() * list.length), list.length - 1)]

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
 * Takes `count` distinct items at random, keeping the pool's order.
 *
 * @remarks
 * Partial Fisher–Yates over the indexes, then sorted back, so the slides
 * still read most popular first. Never mutates `pool`.
 */
export const sampleCarouselItems = <T>(
  pool: readonly T[],
  count: number,
  random: RandomSource = Math.random
): T[] => {
  if (pool.length <= count) return [...pool]

  const indexes = pool.map((_, index) => index)
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (indexes.length - i))
    ;[indexes[i], indexes[j]] = [indexes[j], indexes[i]]
  }
  return indexes
    .slice(0, count)
    .sort((a, b) => a - b)
    .map((index) => pool[index])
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
