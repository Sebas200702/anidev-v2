/**
 * Constants of the preview slot.
 *
 * @module domains/player/services/preview/constants
 */

/** A preview never plays longer than this many seconds. */
export const PREVIEW_MAX_SECONDS = 30

/** Pointer stays over a card this long before its preview starts. */
export const PREVIEW_HOVER_MS = 600

/** A touch stays on a card this long before its preview starts. */
export const PREVIEW_PRESS_MS = 500

/** A touch that moves farther than this many px is a scroll, not a press. */
export const PREVIEW_PRESS_SLOP_PX = 10
