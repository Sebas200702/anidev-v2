/**
 * Home-carousel constants of the anime domain.
 *
 * @module domains/anime/constants/carousel
 */

/**
 * Media assets a home-carousel slide cannot render without.
 *
 * @remarks
 * The slide is built from a banner plus the title's clear logo, so an anime
 * missing either one is not eligible.
 *
 * @see {@link animeCarouselRepository.getPopularWithMedia}
 */
export const CAROUSEL_REQUIRED_MEDIA_TYPES = ['banner', 'clearlogo'] as const

/**
 * Artwork a slide paints behind its copy, best first.
 *
 * @remarks
 * The slide is roughly 16:9 (1440×784 on desktop, 16:10 on mobile). TVDB
 * backgrounds are 1920×1080 and fill it at ~1×; AniList banners are
 * 1900×400 strips that `object-cover` blew up 2–4× (visibly pixelated), so
 * they are only the fallback. Eligibility still requires a banner
 * ({@link CAROUSEL_REQUIRED_MEDIA_TYPES}); 99% of those anime also have a
 * background.
 */
export const CAROUSEL_BACKDROP_TYPES = ['background', 'banner'] as const

/**
 * Every media type the carousel and home feature mappers read: backdrop
 * (`background`, `banner`), clear logo and clear art. Posters and the rest are
 * never used there, so the artwork lookup skips them.
 */
export const ANIME_ARTWORK_MEDIA_TYPES = [
  ...CAROUSEL_BACKDROP_TYPES,
  'clearlogo',
  'clearart',
] as const

/** How many slides the home carousel shows. */
export const CAROUSEL_SLIDE_LIMIT = 6

/**
 * Media source preference when an anime has the same asset from several
 * providers (first match wins).
 */
export const CAROUSEL_SOURCE_PRIORITY = ['anilist', 'kitsu', 'thetvdb'] as const

/** Asset sizes a carousel slide accepts; anything else falls back to `default`. */
export const CAROUSEL_MEDIA_SIZES = ['default', 'small', 'large'] as const

/**
 * Genres the carousel draws its theme from on each request.
 *
 * @remarks
 * MyAnimeList genres (id + display name) of the broad, popular genres, so every draw has a
 * deep pool of anime with banner + clear logo. Niche genres (Avant Garde,
 * Boys/Girls Love…) are left out on purpose. Sports and Slice of Life have
 * fewer well-known titles; when their year window is thin the draw relaxes
 * to the genre alone.
 */
export const CAROUSEL_GENRE_POOL = [
  { id: 1, name: 'Action' },
  { id: 2, name: 'Adventure' },
  { id: 4, name: 'Comedy' },
  { id: 7, name: 'Mystery' },
  { id: 8, name: 'Drama' },
  { id: 10, name: 'Fantasy' },
  { id: 22, name: 'Romance' },
  { id: 24, name: 'Sci-Fi' },
  { id: 30, name: 'Sports' },
  { id: 36, name: 'Slice of Life' },
  { id: 37, name: 'Supernatural' },
  { id: 41, name: 'Suspense' },
] as const

/**
 * Broadcast-year windows a draw may narrow the genre to.
 *
 * @remarks
 * `to` is inclusive; a window without `to` is open-ended (up to today).
 */
export const CAROUSEL_YEAR_WINDOWS = [
  { from: 2000, to: 2012 },
  { from: 2013, to: 2019 },
  { from: 2020 },
] as const

/** Probability (0–1) that a draw also applies a year window. */
export const CAROUSEL_YEAR_FILTER_CHANCE = 0.5

/**
 * How many of the most popular matches form the pool a draw samples from.
 *
 * @remarks
 * Large enough to vary between reloads, small enough to keep slides to
 * well-known titles.
 */
export const CAROUSEL_CANDIDATE_POOL = 24

/**
 * Worst MyAnimeList popularity rank a carousel slide may have.
 *
 * @remarks
 * Keeps the random draws to titles people actually know: the top 1000 still
 * leaves 50–200 eligible anime per pooled genre.
 */
export const CAROUSEL_POPULARITY_CAP = 1000
