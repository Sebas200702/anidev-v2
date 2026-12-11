/**
 * Constants shared by the music domain.
 *
 * @module domains/music/constants
 */

/** Database type codes of a music theme. */
export const MUSIC_TYPE_CODES = ['OP', 'ED', 'UNK'] as const

/** A database music type code (`OP`, `ED` or `UNK`). */
export type MusicTypeCode = (typeof MUSIC_TYPE_CODES)[number]

/**
 * Accepted `type` query values (lowercase) and the code each one maps to.
 *
 * @remarks Lookups lowercase the incoming value, so `Ed` and `OPENING` match.
 */
export const MUSIC_TYPE_CODE_BY_LABEL: Record<string, MusicTypeCode> = {
  opening: 'OP',
  ending: 'ED',
  unknown: 'UNK',
  op: 'OP',
  ed: 'ED',
  unk: 'UNK',
}

/**
 * Width in px requested for a song cover through `/media/music/{id}/cover`.
 *
 * @remarks The 80px playlist square of the theme row at 2x density; shared by
 * the anime theme mapper and the music card so both hit the same cached URL.
 */
export const MUSIC_COVER_WIDTH = 160

/** Edge in px of the song covers read from the iTunes artwork CDN. */
export const ITUNES_ARTWORK_SIZE = 600

/** Store country used when a theme's store link carries none. */
export const ITUNES_DEFAULT_COUNTRY = 'us'

/** Store country searched by title and artist (anime themes are Japanese). */
export const ITUNES_SEARCH_COUNTRY = 'jp'

/** Timeout in ms of one cover lookup (iTunes or Spotify oEmbed). */
export const COVER_LOOKUP_TIMEOUT_MS = 4000

/**
 * Store slugs catalogued in `music_stream.provider`, in display priority.
 *
 * @remarks The distinct values of the column (MAL lists Spotify, Apple Music
 * and Amazon Music per theme). Filters normalize provider lists to this order
 * so equivalent requests share one cache key.
 */
export const MUSIC_STREAM_PROVIDERS = ['spotify', 'apple', 'amazon'] as const

/** A store slug of {@link MUSIC_STREAM_PROVIDERS}. */
export type MusicStreamProvider = (typeof MUSIC_STREAM_PROVIDERS)[number]

/**
 * Sorts of the music list: `relevance` (search ranking; id order without a
 * query), `year` (newest release first) and `title` (alphabetical).
 */
export const MUSIC_LIST_SORTS = [
  'relevance',
  'year',
  'title',
  'popularity',
] as const

/** Sorts of the artist search: `relevance`, `songs` (most first) and `name`. */
export const ARTIST_SEARCH_SORTS = ['relevance', 'songs', 'name'] as const

/** Earliest release year accepted by the music list `year` filter. */
export const MUSIC_MIN_RELEASE_YEAR = 1900

/** Latest release year accepted by the music list `year` filter. */
export const MUSIC_MAX_RELEASE_YEAR = 2100
