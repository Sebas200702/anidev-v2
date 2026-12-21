/**
 * Constants of the enhancement runtime.
 *
 * @module domains/player/services/enhance/constants
 */

/** Usual anime frame rate; the load is never measured against less. */
export const NOMINAL_FPS = 24

/** Milliseconds between two readings of the performance overlay. */
export const STATS_INTERVAL_MS = 500

/** Span each reading covers, in milliseconds. */
export const STATS_WINDOW_MS = 1000

/** Milliseconds a resize waits before the canvas is rebuilt. */
export const RESIZE_DEBOUNCE_MS = 150

/** Extra attempts after a transient failure rendering a manga page. */
export const STILL_RETRIES = 1

/** Longest one attempt at a manga page may take, in milliseconds. */
export const STILL_TIMEOUT_MS = 20_000
