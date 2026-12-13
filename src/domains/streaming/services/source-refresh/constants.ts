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

/**
 * Age after which a cached playback entry is refreshed silently on the next
 * episode load, well before the 24 h cache life, so a viewer never meets a
 * link the provider already expired.
 */
export const SOURCE_STALE_AFTER_MS = 3 * 60 * 60_000

/** Pause between follow-up asks while the scraper still has providers pending. */
export const SOURCE_FOLLOW_INTERVAL_MS = 2_000

/** Follow-up asks per refresh; past it the entry stays as it is. */
export const SOURCE_FOLLOW_MAX_ATTEMPTS = 8
