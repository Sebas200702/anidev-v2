/**
 * Limits of the image search request.
 *
 * @module domains/search/utils/image-request/constants
 */

/** Maximum accepted image payload size (5 MiB). */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Accepted image MIME types for reverse image search. */
export const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

export const MULTIPART_OVERHEAD_BYTES = 65_536
export const DATA_URL_PREFIX_RE = /^data:([^;,]+);base64,/i
