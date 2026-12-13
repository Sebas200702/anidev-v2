/**
 * Constants for the signed manga image token.
 *
 * @module domains/manga/services/manga-image-token/constants
 */

/** Seconds a page-image URL stays valid; long enough to read a chapter. */
export const MANGA_IMAGE_TOKEN_TTL_SECONDS = 6 * 60 * 60

/** Public path of the page-image proxy (`GET /api/manga/image/:token`). */
export const MANGA_IMAGE_PROXY_PATH = '/api/manga/image/'
