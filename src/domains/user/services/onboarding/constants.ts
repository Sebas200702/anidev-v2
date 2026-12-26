/**
 * @module domains/user/services/onboarding/constants
 */

export const PLACEHOLDER_IMAGE = '/placeholder.webp'

/** Anime on the banner of the theme preview. */
export const PREVIEW_HERO = {
  animeId: 33352,
  title: 'Violet Evergarden',
  meta: 'TV · 2018 · 13 episodes',
} as const

export const PREVIEW_POSTERS = 5

/**
 * Genres offered, each with the anime background that stands for it
 * (`variant` counts from 1, like the banners of the profile gallery).
 */
export const GENRE_TILES = [
  { id: 1, name: 'Action', animeId: 16498, variant: 1 },
  { id: 2, name: 'Adventure', animeId: 21, variant: 4 },
  { id: 4, name: 'Comedy', animeId: 50265, variant: 4 },
  { id: 8, name: 'Drama', animeId: 33352, variant: 1 },
  { id: 10, name: 'Fantasy', animeId: 52991, variant: 2 },
  { id: 7, name: 'Mystery', animeId: 19, variant: 3 },
  { id: 22, name: 'Romance', animeId: 28851, variant: 3 },
  { id: 24, name: 'Sci-Fi', animeId: 30, variant: 3 },
  { id: 36, name: 'Slice of Life', animeId: 28851, variant: 2 },
  { id: 30, name: 'Sports', animeId: 20583, variant: 3 },
  { id: 37, name: 'Supernatural', animeId: 269, variant: 1 },
  { id: 41, name: 'Suspense', animeId: 1535, variant: 1 },
] as const
