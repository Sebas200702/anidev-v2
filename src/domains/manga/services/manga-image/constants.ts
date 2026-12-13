/**
 * Constants for the manga page-image proxy.
 *
 * @module domains/manga/services/manga-image/constants
 */

/** Upstream fetch attempts per image. */
export const MANGA_IMAGE_FETCH_ATTEMPTS = 4

/** Base pause between attempts; attempt `n` waits `n * base` milliseconds. */
export const MANGA_IMAGE_RETRY_DELAY_MS = 700

/**
 * Upstream statuses worth asking again: CDN throttling (429), nodes that
 * briefly miss a freshly published page (404) and transient server errors.
 */
export const MANGA_IMAGE_RETRYABLE_STATUSES: ReadonlySet<number> = new Set([
  404, 408, 425, 429, 500, 502, 503, 504,
])
