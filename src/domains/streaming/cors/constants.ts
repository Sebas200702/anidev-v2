/**
 * CORS constants for the signed streaming proxy.
 *
 * @module domains/streaming/cors/constants
 */

/** Response headers a cross-origin media receiver may read. */
export const STREAM_CORS_EXPOSED_HEADERS = [
  'Content-Range',
  'Content-Length',
  'Accept-Ranges',
] as const

/** Methods the proxy answers to cross-origin callers. */
export const STREAM_CORS_METHODS = 'GET, HEAD, OPTIONS'

/** Request headers a receiver may send (partial reads). */
export const STREAM_CORS_ALLOWED_HEADERS = 'Range'

/** Seconds a browser may cache the preflight answer. */
export const STREAM_CORS_MAX_AGE_SECONDS = 86_400
