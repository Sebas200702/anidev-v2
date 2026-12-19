/**
 * Constants of the search preview facts and formatters.
 *
 * @module domains/search/utils/preview-facts/constants
 */

/** Most facts the two-column grid shows. */
export const QUICK_SEARCH_PREVIEW_FACT_LIMIT = 4

/** Short month names of the preview dates (`Sep ’23`). */
export const QUICK_SEARCH_PREVIEW_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

/** Label of a song type code. */
export const QUICK_SEARCH_PREVIEW_SONG_TYPES: Record<string, string> = {
  OP: 'Opening',
  ED: 'Ending',
}

/** Season meta part of an anime row (`FALL 2023`). */
export const QUICK_SEARCH_PREVIEW_SEASON =
  /^(?:WINTER|SPRING|SUMMER|FALL) \d{4}$/

/** Episode-count meta part of an anime row (`28 EP`). */
export const QUICK_SEARCH_PREVIEW_EPISODES = /^(\d+) EP$/

/** Leading ISO date of an API value (`2023-09-29…`). */
export const QUICK_SEARCH_PREVIEW_ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/
