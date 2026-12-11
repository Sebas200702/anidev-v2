/**
 * Limits and copy of the generated (system) playlists.
 *
 * @module domains/user/services/system-playlists/constants
 * @remarks Names and descriptions are English; the UI layer localizes them.
 */

/** Tracks one generated playlist keeps (well under the 1000-track cap). */
export const SYSTEM_PLAYLIST_TRACK_LIMIT = 50

/** A generated playlist with fewer tracks is not published. */
export const MIN_SYSTEM_PLAYLIST_TRACKS = 5

/** Most recent seasons that get a playlist. */
export const SEASON_PLAYLIST_COUNT = 4

/** Genres with the most playable tracks that get a playlist. */
export const GENRE_PLAYLIST_COUNT = 12

/** Artists that get a playlist, and the playable tracks they need. */
export const ARTIST_PLAYLIST_COUNT = 20
export const ARTIST_MIN_TRACKS = 8

/** Stable `generator_key` of each kind. */
export const POPULAR_GENERATOR_KEY = 'popular:global'
export const seasonGeneratorKey = (year: number, season: string) =>
  `season:${year}-${season}`
export const genreGeneratorKey = (slug: string) => `genre:${slug}`
export const artistGeneratorKey = (artistId: number) => `artist:${artistId}`

export const POPULAR_PLAYLIST_NAME = 'Most popular anime songs'
export const POPULAR_PLAYLIST_DESCRIPTION =
  'The openings and endings of the most followed anime.'
