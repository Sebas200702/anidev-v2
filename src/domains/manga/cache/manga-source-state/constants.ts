/**
 * Constants for the shared manga chapter refresh state.
 *
 * @module domains/manga/cache/manga-source-state/constants
 */

/**
 * Seconds the "chapters still hydrating" flag lives. Set when a refresh
 * starts, so it must outlive the scraper call (`PROVIDER_SERVICE_TIMEOUT_MS`,
 * 12s by default) plus margin; the refresher clears it as soon as it settles.
 */
export const MANGA_PENDING_TTL_SECONDS = 30

/** Seconds between page-load background refreshes of one manga (all instances). */
export const MANGA_REFRESH_COOLDOWN_SECONDS = 300
