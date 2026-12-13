/**
 * Timings of the hero read button while it waits for the chapter list.
 *
 * @module domains/manga/utils/manga-read-state/constants
 */

/** Pause between two chapter-list requests. */
export const READ_POLL_INTERVAL_MS = 1500

/** How long the button waits for a pending list before giving up. */
export const READ_TIMEOUT_MS = 15000
