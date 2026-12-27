/**
 * Constants of the artist page tabs and lists.
 *
 * @module domains/music/utils/artist-page-tab/constants
 */

/** Tabs of the artist page, in nav order; `overview` is the bare URL. */
export const ARTIST_TABS = [
  'overview',
  'songs',
  'anime',
  'voices',
  'media',
] as const

/** Tab rendered by `/artist/:id/:slug` (no tab segment). */
export const DEFAULT_ARTIST_TAB = 'overview'

/** Visible nav label per tab. */
export const ARTIST_TAB_LABELS = {
  overview: 'Overview',
  songs: 'Songs',
  anime: 'Anime',
  voices: 'Voice roles',
  media: 'Media',
} as const

/** Items per page of each full tab. */
export const ARTIST_PAGE_SIZES = {
  songs: 20,
  anime: 24,
  voices: 24,
} as const

/** Items each list shows on the Overview summary. */
export const ARTIST_OVERVIEW_LIMITS = {
  songs: 6,
  anime: 6,
  voices: 5,
} as const

/** Pages past this are a 404; keeps `?page=` from paging into thin air. */
export const ARTIST_MAX_PAGE = 500

/** Slug of an artist whose name has no letters or digits (`???`). */
export const ARTIST_FALLBACK_SLUG = 'artist'
