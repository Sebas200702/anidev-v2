/**
 * Constants of the music result cards.
 *
 * @module domains/search/components/search-song-card/constants
 */

/** Bars drawn in the list row's waveform lane. */
export const WAVEFORM_BARS = 56

/** Bars drawn on a phone, where the lane is narrower. */
export const WAVEFORM_BARS_COMPACT = 36

/** Height classes of a waveform bar, from shortest to tallest. */
export const WAVEFORM_HEIGHT_CLASSES = [
  'h-1',
  'h-1.5',
  'h-2',
  'h-2.5',
  'h-3',
  'h-3.5',
  'h-4',
  'h-5',
] as const

/** Number of distinct bar heights. */
export const WAVEFORM_LEVELS = WAVEFORM_HEIGHT_CLASSES.length

/** Marks the element the theme player writes progress onto. */
export const THEME_CARD_ATTRIBUTE = 'data-theme-card'
