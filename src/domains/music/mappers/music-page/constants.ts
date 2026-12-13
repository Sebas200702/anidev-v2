/**
 * @module domains/music/mappers/music-page/constants
 * @remarks Fixed values of the song page mapping.
 */

/** Width of the cover in the hero and the share image. */
export const MUSIC_PAGE_COVER_WIDTH = 640

/** Store slugs shown on the page, with their label. Order = display order. */
export const MUSIC_PAGE_STORES: Record<string, string> = {
  spotify: 'Spotify',
  apple: 'Apple Music',
  amazon: 'Amazon Music',
}

/** Songs shown in "Más de …" and in "Temas de …". */
export const MUSIC_PAGE_ARTIST_SONGS_LIMIT = 5
export const MUSIC_PAGE_ANIME_SONGS_LIMIT = 8

/** Description of the page when the song has no anime or artist to mention. */
export const MUSIC_PAGE_DESCRIPTION_TAIL =
  'Escucha la canción, mira el video y sigue la letra en AniDev.'
