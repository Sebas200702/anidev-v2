/**
 * Constants of the quick-search preview panel.
 *
 * @module shared/components/quick-search/preview-constants
 */

/** Pause after the active row changes before its extras are fetched (ms). */
export const QUICK_SEARCH_PREVIEW_DEBOUNCE_MS = 150

/** Endpoint of the per-catalog preview extras. */
export const QUICK_SEARCH_PREVIEW_ENDPOINT = '/api/search/preview'

/** Genre chips shown before the `+N` overflow chip. */
export const QUICK_SEARCH_PREVIEW_GENRE_LIMIT = 3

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

/** Viewports that show the panel (Tailwind `sm`); others skip the fetch. */
export const QUICK_SEARCH_PREVIEW_MEDIA = '(min-width: 40rem)'
