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

/** Scraper endpoint that resolves the playable sources of one music track. */
export const MUSIC_RESOLVE_PATH = '/v1/resolve-music'

/** Key prefix of the short-lived marker left when a source resolve fails. */
export const MUSIC_SOURCE_FAILURE_KEY_PREFIX = 'music-src-fail'

/**
 * Providers whose media can never be a player source (S2).
 *
 * @remarks Their terms only allow playback inside their own players.
 */
export const MUSIC_BLOCKED_SOURCE_PROVIDERS = ['youtube', 'spotify'] as const

/** Hosts (and their subdomains) that never count as a playable file. */
export const MUSIC_BLOCKED_SOURCE_HOSTS = [
  'youtube.com',
  'youtu.be',
  'spotify.com',
  'scdn.co',
] as const

/** Provider label of sources read from `music_resolution`. */
export const MUSIC_STORED_SOURCE_PROVIDER = 'stored'

/** Scraper endpoint that resolves the raw lyrics of one music track. */
export const MUSIC_LYRICS_PATH = '/v1/resolve-lyrics'

/** Key prefix of the short-lived marker left when a lyrics resolve fails. */
export const MUSIC_LYRICS_FAILURE_KEY_PREFIX = 'music-lyrics-fail'

/** Accepted `cut` query values: `version:<int>` or `episode:<int>:<int>:<int>`. */
export const MUSIC_LYRIC_CUT_KEY_PATTERN = /^(version:\d+|episode:\d+:\d+:\d+)$/

/** Cache key prefix of machine-translated lyrics (per song, language, text). */
export const MUSIC_LYRICS_TRANSLATION_KEY_PREFIX = 'music-lyrics-tr'

/** Languages offered as on-demand machine translations. */
export const LYRICS_TRANSLATION_TARGETS = ['es', 'en'] as const

/** Bump to drop cached machine translations after a quality change. */
export const LYRICS_TRANSLATION_VERSION = 2

/** Consecutive lyric lines translated together as one context chunk. */
export const LYRICS_TRANSLATION_CHUNK_LINES = 8
