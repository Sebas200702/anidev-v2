/**
 * Constants for the shared source refresh state.
 *
 * @module domains/streaming/cache/source-refresh-state/constants
 */

/**
 * Seconds the "playback still hydrating" flag lives. Set when a refresh starts,
 * so it must outlive the scraper call (`PROVIDER_SERVICE_TIMEOUT_MS`, 12s by
 * default) plus margin; the refresher clears it as soon as the scraper settles.
 */
export const PLAYBACK_PENDING_TTL_SECONDS = 30

/** Seconds between page-load background refreshes of one episode (all instances). */
export const SOURCE_REFRESH_COOLDOWN_SECONDS = 300
