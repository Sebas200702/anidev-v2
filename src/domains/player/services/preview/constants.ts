/**
 * Constants of the preview slot.
 *
 * @module domains/player/services/preview/constants
 */

/** A preview never plays longer than this many seconds. */
export const PREVIEW_MAX_SECONDS = 30

/** Most audio elements kept buffered ahead of a click (least recent drops). */
export const PREVIEW_PRIME_MAX = 8

/** A card must stay visible this long before its audio is buffered. */
export const PREVIEW_VISIBLE_DELAY_MS = 150

/** Cards this close to the viewport count as visible. */
export const PREVIEW_VISIBLE_MARGIN = '120px'

/** A failed preview shows its error this long, then the button resets. */
export const PREVIEW_ERROR_RESET_MS = 4000
