/**
 * Handshake-timeout fetch and limiter key for the media proxy.
 *
 * @module domains/media/services/media-fetch/handshake-fetch
 */
import { MEDIA_FETCH_HANDSHAKE_TIMEOUT_MS } from '@media/constants'
import { fetchFollowingSafeRedirects } from './redirects'

/**
 * Fetches with the timeout applied only to the response handshake.
 *
 * @remarks `AbortSignal.timeout` would also cut a long body stream. Here the
 * timer is cleared once headers arrive, so slow-but-healthy streams finish.
 * A caller-provided signal is combined with the timer (either aborts).
 * @internal
 */
export const fetchWithHandshakeTimeout = async (
  mediaUrl: string,
  init: RequestInit,
  signal?: AbortSignal
): Promise<Response> => {
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(),
    MEDIA_FETCH_HANDSHAKE_TIMEOUT_MS
  )
  try {
    // The client's abort still reaches the body stream after the timer is cleared.
    return await fetchFollowingSafeRedirects(mediaUrl, {
      ...init,
      signal: signal
        ? AbortSignal.any([signal, controller.signal])
        : controller.signal,
    })
  } finally {
    clearTimeout(timer)
  }
}

/** Limiter key; an unparsable URL falls through to the safety checks later. */
export const hostKey = (mediaUrl: string): string => {
  try {
    return new URL(mediaUrl).host
  } catch {
    return mediaUrl
  }
}
