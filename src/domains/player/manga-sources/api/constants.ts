/**
 * Constants of the API-backed manga source.
 *
 * @module domains/player/manga-sources/api/constants
 */

/** Source id stored in {@link MangaPayload.sourceId}. */
export const API_MANGA_SOURCE_ID = 'api'

/** Quiet re-asks while the server is still hydrating a chapter list. */
export const PENDING_MAX_RETRIES = 4

/** Delay between hydration re-asks, in milliseconds. */
export const PENDING_RETRY_DELAY_MS = 2000
