/**
 * Mini-player geometry and gesture constants. Re-exported from `./constants`.
 *
 * @module domains/player/mini-constants
 */

/** Safe margin between the mini-player and the viewport edges, in px. */
export const MINI_MARGIN_PX = 16

/** Distance an Alt+arrow press moves the mini-player, in px. */
export const MINI_KEY_STEP_PX = 16

/** Default (small) mini-player card width, in px. */
export const MINI_WIDTH_PX = 320

/** Narrowest mini-player card the corner handle allows, in px. */
export const MINI_MIN_WIDTH_PX = 240

/** Widest mini-player card the corner handle allows, in px. */
export const MINI_MAX_WIDTH_PX = 560

/** Width the double click switches to from the small size, in px. */
export const MINI_LARGE_WIDTH_PX = 480

/** Vertical travel that turns a touch drag on the mobile bar into a swipe. */
export const SWIPE_THRESHOLD_PX = 64

/** Pointer travel under which a press on the mini media counts as a click. */
export const MINI_DRAG_THRESHOLD_PX = 4
