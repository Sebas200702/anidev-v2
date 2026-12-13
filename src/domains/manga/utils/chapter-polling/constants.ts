/**
 * Constants of the chapter polling logic.
 *
 * @module domains/manga/utils/chapter-polling/constants
 */

/** First wait between two asks, in milliseconds. */
export const POLL_BASE_MS = 1_500

/** Each wait is this many times the previous one. */
export const POLL_GROWTH = 1.6

/** Longest wait between two asks, in milliseconds. */
export const POLL_MAX_MS = 8_000

/** After this long without chapters the user gets the friendly empty state. */
export const POLL_DEADLINE_MS = 75_000
