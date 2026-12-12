/**
 * URL detection for opaque payloads.
 *
 * @module domains/party/utils/contains-url
 */

/**
 * Whether any string inside `value` contains an `http(s)://` URL.
 *
 * @remarks
 * Rooms never ship media URLs: they expire and are per-client. Payloads carry
 * stable resource ids instead, and each client resolves its own sources.
 */
export const containsUrl = (value: unknown): boolean => {
  if (typeof value === 'string') return /https?:\/\//i.test(value)
  if (Array.isArray(value)) return value.some(containsUrl)
  if (value && typeof value === 'object') {
    return Object.values(value).some(containsUrl)
  }
  return false
}
