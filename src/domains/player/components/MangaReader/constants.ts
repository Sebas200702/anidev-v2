/**
 * Constants of the manga reader surface.
 *
 * @module domains/player/components/MangaReader/constants
 */

/** Pointer travel under which a press is a tap, in px. */
export const TAP_SLOP_PX = 6

/** Finger travel under which a touch press is a tap, in px (fingers jitter). */
export const TOUCH_TAP_SLOP_PX = 10

/** Window for a second tap to count as a double tap, in ms. */
export const DOUBLE_TAP_MS = 260

/** Zoom change per wheel delta unit with Ctrl held. */
export const WHEEL_ZOOM_STEP = 0.0015

/** Reader background classes, from the tokens. */
export const BACKGROUNDS = {
  black: 'bg-surface',
  white: 'bg-neutral-50',
  sepia: 'bg-paper',
} as const
