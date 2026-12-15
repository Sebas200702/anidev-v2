/**
 * Constants of the song page blocks mapper.
 *
 * @module domains/music/mappers/song-page-blocks/constants
 */

/** Sort rank of a theme type: openings, then endings, then the rest. */
export const THEME_TYPE_ORDER = { OP: 0, ED: 1 } as const

/** Most songs of the artist shown as thumbnails. */
export const ARTIST_THUMB_LIMIT = 4

/** Display label of a theme type code. */
export const THEME_TYPE_LABELS = { OP: 'Opening', ED: 'Ending' } as const
