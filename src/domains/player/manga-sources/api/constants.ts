/**
 * Constants of the API-backed manga source.
 *
 * @module domains/player/manga-sources/api/constants
 */

/** Source id stored in {@link MangaPayload.sourceId}. */
export const API_MANGA_SOURCE_ID = 'api'

/** Wait before a chapter whose pages came back empty is asked once more. */
export const PAGES_RETRY_DELAY_MS = 1500
