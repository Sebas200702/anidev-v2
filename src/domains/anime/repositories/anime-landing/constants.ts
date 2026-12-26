/**
 * The editorial picks of the anime landing.
 *
 * @module domains/anime/repositories/anime-landing/constants
 */

/** Genres with a tile, in the order they are drawn. */
export const LANDING_GENRES = [
  'Action',
  'Fantasy',
  'Comedy',
  'Romance',
  'Sci-Fi',
  'Drama',
  'Adventure',
  'Supernatural',
] as const

export const LANDING_FORMATS = [
  'TV',
  'Movie',
  'ONA',
  'OVA',
  'Special',
  'Music',
] as const

export const LANDING_STUDIOS = [
  'Kyoto Animation',
  'Madhouse',
  'MAPPA',
  'ufotable',
  'Production I.G',
  'Wit Studio',
  'A-1 Pictures',
  'CloverWorks',
  'Sunrise',
  'Toei Animation',
] as const

export const AIRING_STATUS = 'Currently Airing'
