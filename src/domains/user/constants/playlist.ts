/**
 * Playlist limits and enums.
 *
 * @module domains/user/constants/playlist
 */

/** Playlists one user can own. */
export const MAX_PLAYLISTS_PER_USER = 200

/** Tracks one playlist can hold. */
export const MAX_TRACKS_PER_PLAYLIST = 1000

/** Accepted playlist name length (characters, after trimming). */
export const PLAYLIST_NAME_MIN_LENGTH = 1
export const PLAYLIST_NAME_MAX_LENGTH = 100

/** Who owns a playlist: a user, or AniDev itself (generated). */
export const PLAYLIST_OWNER_KINDS = ['user', 'system'] as const

/** Playlist visibilities: `private` (owner only), `unlisted` (anyone with the id) or `published` (also searchable). */
export const PLAYLIST_VISIBILITIES = [
  'private',
  'unlisted',
  'published',
] as const

/** Longest accepted playlist description. */
export const PLAYLIST_DESCRIPTION_MAX_LENGTH = 500

/** Published playlists a search page returns by default. */
export const PUBLISHED_PAGE_SIZE = 20

/** Published playlists one search page returns at most. */
export const MAX_PUBLISHED_PAGE_SIZE = 50

/** Playlists listed on a song page ("Está en playlists"). */
export const CONTAINING_PLAYLISTS_LIMIT = 6
