/**
 * @module domains/music/services/music-page/constants
 * @remarks Query values of the song page service.
 */

/**
 * Songs requested for "Más de …": one more than shown, because the current
 * song can be among them and is dropped by the mapper.
 */
export const MUSIC_PAGE_ARTIST_FETCH = { page: 1, limit: 6 } as const
