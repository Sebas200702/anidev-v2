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
