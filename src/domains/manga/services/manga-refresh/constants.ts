/**
 * Constants for the manga chapter refresher.
 *
 * @module domains/manga/services/manga-refresh/constants
 */

/** Longest the page loader waits for a first chapter list before rendering. */
export const MANGA_REFRESH_WAIT_MS = 6_000

/** Scope key of a refresh that is not tied to one language. */
export const MANGA_REFRESH_ALL = '*'

/**
 * Seconds between resolves of one language that has NO stored chapters. Short
 * on purpose: the reader's retry button must be able to start a new attempt.
 */
export const MANGA_MISSING_COOLDOWN_SECONDS = 45
