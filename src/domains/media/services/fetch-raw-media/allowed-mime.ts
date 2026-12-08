/**
 * MIME allowlist for the raw media proxy.
 *
 * @module domains/media/services/fetch-raw-media/allowed-mime
 * @remarks
 * Explicit list instead of `image/*`: `image/svg+xml` served inline from our
 * origin executes scripts, and there is no CSP on `/media` to contain it.
 */

const ALLOWED_RAW_MIME_TYPES = new Set([
  'application/octet-stream',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'video/mp4',
  'video/webm',
  'video/ogg',
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
  'audio/ogg',
  'audio/opus',
  'audio/wav',
  'audio/webm',
  'audio/flac',
])

/** `true` when the proxy may relay a body with this MIME type. */
export const isAllowedRawMime = (mimeType: string): boolean =>
  ALLOWED_RAW_MIME_TYPES.has(mimeType.toLowerCase())
