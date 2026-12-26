/**
 * Constants of the music result cards.
 *
 * @module domains/search/components/search-song-card/constants
 */

/** Bars drawn in the row's waveform column: enough for its widest size. */
export const WAVEFORM_BARS = 96

/** Bar heights in px, from shortest to tallest (`h-1` … `h-5`). */
export const WAVEFORM_HEIGHT_PX = [4, 6, 8, 10, 12, 14, 16, 20] as const

/** Height of the waveform lane in px (`h-5`). */
export const WAVEFORM_LANE_HEIGHT = 20

/** Width of one bar in px. */
export const WAVEFORM_BAR_WIDTH = 2

/** Distance between the left edges of two bars in px (bar + 2px gap). */
export const WAVEFORM_BAR_PITCH = 4

/** Number of distinct bar heights. */
export const WAVEFORM_LEVELS = WAVEFORM_HEIGHT_PX.length
