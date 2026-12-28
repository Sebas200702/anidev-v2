/**
 * Constants of the song page blocks mapper.
 *
 * @module domains/music/mappers/song-page-blocks/constants
 */

/** Sort rank of a theme type: openings, then endings, then the rest. */
export const THEME_TYPE_ORDER = { OP: 0, ED: 1 } as const

/** Most other songs of the artist shown as cards. */
export const ARTIST_SONG_LIMIT = 4
