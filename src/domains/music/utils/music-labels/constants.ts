/**
 * @module domains/music/utils/music-labels/constants
 * @remarks Spanish vocabulary of the song page labels.
 */

/** Hero kind of a theme by type code. */
export const THEME_KIND_LABELS: Record<string, string> = {
  OP: 'Opening',
  ED: 'Ending',
  UNK: 'Tema',
}

/** MAL season keys in Spanish. */
export const SEASON_LABELS: Record<string, string> = {
  winter: 'Invierno',
  spring: 'Primavera',
  summer: 'Verano',
  fall: 'Otoño',
}

/** Episode text made only of numbers, ranges and separators (`1, 3-5`). */
export const EPISODES_NUMERIC_TEXT = /^[\d\s,\-–]+$/
