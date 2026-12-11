/**
 * Timing for the episode source refresher.
 *
 * @module domains/streaming/services/source-refresh/constants
 */

/**
 * Window in which a refresh attempt counts as recent. Keeps a failing
 * manifest from re-triggering the provider service in a loop right after the
 * page-load refresh already ran.
 */
export const SOURCE_REFRESH_COOLDOWN_MS = 60_000

/**
 * Longest a manifest request waits for an in-flight refresh before serving
 * the stored URL anyway (the provider service usually answers in ~2 s).
 */
export const SOURCE_REFRESH_WAIT_MS = 8000
