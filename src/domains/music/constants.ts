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

/** Edge in px of the song covers read from the iTunes artwork CDN. */
export const ITUNES_ARTWORK_SIZE = 600

/** Store country used when a theme's store link carries none. */
export const ITUNES_DEFAULT_COUNTRY = 'us'

/** Store country searched by title and artist (anime themes are Japanese). */
export const ITUNES_SEARCH_COUNTRY = 'jp'

/** Timeout in ms of one cover lookup (iTunes or Spotify oEmbed). */
export const COVER_LOOKUP_TIMEOUT_MS = 4000
