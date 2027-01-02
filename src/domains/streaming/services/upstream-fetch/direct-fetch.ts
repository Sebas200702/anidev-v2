/**
 * Direct upstream fetch with a handshake-only timeout and browser-like headers.
 *
 * @module domains/streaming/services/upstream-fetch/direct-fetch
 */
import { fetchFollowingSafeRedirects } from '@media/services/media-fetch'
import {
  STREAM_ACCEPT_ENCODING,
  STREAM_UPSTREAM_HANDSHAKE_TIMEOUT_MS,
  STREAM_USER_AGENT,
} from '@streaming/constants'
import type { UpstreamHeaders } from '@streaming/types/streaming-types'
import { pinnedFetch } from './pinned-fetch'

/**
 * Fetches with the timeout applied only to the response handshake, so a slow
 * but healthy segment body is never cut mid-stream (same pattern as the media
 * proxy).
 */
export const fetchWithHandshakeTimeout = (
  url: string,
  init: RequestInit
): Promise<Response> => {
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(),
    STREAM_UPSTREAM_HANDSHAKE_TIMEOUT_MS
  )
  const signal = init.signal
    ? AbortSignal.any([controller.signal, init.signal])
    : controller.signal
  return fetchFollowingSafeRedirects(
    url,
    { ...init, signal },
    pinnedFetch
  ).finally(() => clearTimeout(timer))
}

/** Browser-like base headers (CDN compatibility), extended per host. */
export const directFetch = (
  url: string,
  headers: UpstreamHeaders,
  range?: string,
  signal?: AbortSignal
): Promise<Response> =>
  fetchWithHandshakeTimeout(url, {
    signal,
    headers: {
      'User-Agent': STREAM_USER_AGENT,
      Accept: '*/*',
      'Accept-Encoding': STREAM_ACCEPT_ENCODING,
      ...headers,
      ...(range ? { Range: range } : {}),
    },
  })
