/**
 * Client helpers that report a playback source failure to the server.
 *
 * @module domains/anime/components/videojs-episode-player/report-source-failure
 * @remarks
 * The server remembers the failure for every user (see
 * `POST /api/stream/failures`). Reports are best effort: nothing here throws.
 */

/** Endpoint that receives failure reports. */
export const SOURCE_FAILURE_ENDPOINT = '/api/stream/failures'

/** The three parts of a signed stream URL: `/api/stream/{sourceId}/{expiry}/{hmac}`. */
export interface SignedSourceRef {
  sourceId: string
  expiry: string
  hmac: string
}

const SIGNED_PATH =
  /\/api\/stream\/(\d+\.[A-Za-z0-9_-]+\.(?:sub|dub))\/(\d+)\/([0-9a-f]{64})(?:\/|$)/

/**
 * Extracts the signature parts from a signed stream URL.
 *
 * @param url - Absolute or origin-relative signed stream URL
 * @returns The parts, or `null` when the URL is not a signed stream URL
 */
export const parseSignedSourceRef = (url: string): SignedSourceRef | null => {
  const match = SIGNED_PATH.exec(url)
  if (!match) return null
  const [, sourceId = '', expiry = '', hmac = ''] = match
  return { sourceId, expiry, hmac }
}

/**
 * Reports a failed source without ever throwing.
 *
 * @param ref - Signature parts of the failed source's stream URL
 * @remarks Prefers `navigator.sendBeacon` (survives page unload) with a JSON
 * `Blob`; falls back to `fetch` with `keepalive`.
 */
export const reportSourceFailure = (ref: SignedSourceRef): void => {
  try {
    const body = JSON.stringify(ref)
    const blob = new Blob([body], { type: 'application/json' })
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.sendBeacon === 'function' &&
      navigator.sendBeacon(SOURCE_FAILURE_ENDPOINT, blob)
    ) {
      return
    }
    void fetch(SOURCE_FAILURE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined)
  } catch {
    // Best effort: a report must never break playback.
  }
}
