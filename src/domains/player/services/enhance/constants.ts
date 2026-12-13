/**
 * Constants of the enhancement runtime.
 *
 * @module domains/player/services/enhance/constants
 */

/** Frames averaged before the performance overlay updates. */
export const FRAME_TIME_SAMPLES = 12

/** Milliseconds a resize waits before the canvas is rebuilt. */
export const RESIZE_DEBOUNCE_MS = 150

/** Extra attempts after a transient failure rendering a manga page. */
export const STILL_RETRIES = 1

/** Longest one attempt at a manga page may take, in milliseconds. */
export const STILL_TIMEOUT_MS = 20_000
