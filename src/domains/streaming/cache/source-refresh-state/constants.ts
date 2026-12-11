/**
 * Constants for the shared source refresh state.
 *
 * @module domains/streaming/cache/source-refresh-state/constants
 */

/** Seconds the "playback still hydrating" flag lives after an incomplete resolve. */
export const PLAYBACK_PENDING_TTL_SECONDS = 20

/** Seconds between page-load background refreshes of one episode (all instances). */
export const SOURCE_REFRESH_COOLDOWN_SECONDS = 300
