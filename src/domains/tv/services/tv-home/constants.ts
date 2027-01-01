/**
 * Rails of the TV home.
 *
 * @module domains/tv/services/tv-home/constants
 */

/** Cards per rail: enough to browse, few enough for a slow TV. */
export const TV_RAIL_LIMIT = 20

/** Genre rails, in page order (catalog genre name and its heading). */
export const TV_GENRE_RAILS = [
  { genre: 'Action', title: 'Action' },
  { genre: 'Romance', title: 'Romance' },
  { genre: 'Comedy', title: 'Comedy' },
  { genre: 'Fantasy', title: 'Fantasy' },
] as const
