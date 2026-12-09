/**
 * Upstream stream fetching with the keeply proxy and per-host headers.
 *
 * @module domains/streaming/services/upstream-fetch/service
 * @remarks
 * Transport for the playback proxy. Routing rules, measured against the live
 * upstream on 2026-12-08 (scraper T5):
 *
 * - HLS (`pl`/`seg`) on a provider host: the provider 403s direct HTTP
 *   clients, so the fetch goes through the keeply proxy — the sealed upstream
 *   URL plus the sealed referer (from the per-host map, row-merged) — with
 *   `https://s1.keeply.top/` first and `https://s2.keeply.top/` as the
 *   serve-time fallback (transport failure or 5xx on s1; no fallback for 4xx).
 * - VTT tracks (`vtt`): fetched DIRECTLY with the per-host headers — the
 *   disguised `.jpeg` subtitle/thumbnail endpoints accept `Origin/Referer:
 *   https://strm.cx/` from plain clients.
 * - An already-proxy-routed URL (keeply host) is fetched directly with the
 *   keeply host's own map headers.
 *
 * The per-host allow-list is asserted before any network call; every hop is
 * validated by {@linkcode fetchFollowingSafeRedirects} (literal + DNS), and
 * the client `Range` header is syntax-checked and passed through for byte
 * serving. Non-OK responses surface as the typed `STREAM_UPSTREAM_ERROR`
 * (503 envelope); 416 keeps the meaningful `RANGE_NOT_SATISFIABLE`.
 */
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { assertValidRangeHeader } from '@media/services/media-fetch'
import { fetchFollowingSafeRedirects } from '@media/services/media-fetch/redirects'
import { buildProxyUrl } from '../../crypto'
import {
  PROXY_A_URL,
  PROXY_B_URL,
  STREAM_ACCEPT_ENCODING,
  STREAM_UPSTREAM_HANDSHAKE_TIMEOUT_MS,
  STREAM_USER_AGENT,
} from '../../constants'
import { assertUpstreamHostAllowed, getUpstreamHeaders } from '../../hosts'
import { streamUpstreamError } from '../../errors'
import type {
  UpstreamHeaders,
  UpstreamTarget,
} from '../../types/streaming-types'

const PROXY_HOSTS = new Set(['s1.keeply.top', 's2.keeply.top'])

const isProxyHost = (host: string): boolean => PROXY_HOSTS.has(host)

/**
 * Fetches with the timeout applied only to the response handshake, so a slow
 * but healthy segment body is never cut mid-stream (same pattern as the media
 * proxy).
 */
const fetchWithHandshakeTimeout = (
  url: string,
  init: RequestInit
): Promise<Response> => {
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(),
    STREAM_UPSTREAM_HANDSHAKE_TIMEOUT_MS
  )
  return fetchFollowingSafeRedirects(url, {
    ...init,
    signal: controller.signal,
  }).finally(() => clearTimeout(timer))
}

/** Browser-like base headers (CDN compatibility), extended per host. */
const directFetch = (
  url: string,
  headers: UpstreamHeaders,
  range?: string
): Promise<Response> =>
  fetchWithHandshakeTimeout(url, {
    headers: {
      'User-Agent': STREAM_USER_AGENT,
      Accept: '*/*',
      'Accept-Encoding': STREAM_ACCEPT_ENCODING,
      ...headers,
      ...(range ? { Range: range } : {}),
    },
  })

/**
 * Fetches an HLS target through the keeply mirrors, s1 → s2.
 *
 * @remarks Fallback is decided at serve time: a transport failure or a 5xx on
 * s1 retries the same build against s2. A 4xx is returned as a typed upstream
 * error without wasting the second mirror. The referer sealed into the URL is
 * the upstream host's merged referer; the request headers to the keeply host
 * itself are the keeply map defaults.
 */
type KeeplyAttemptResult =
  | { ok: true; response: Response }
  | { ok: false; status: number | null; cause?: unknown }

const attemptKeeplyProxy = async (
  proxy: string,
  target: UpstreamTarget,
  keeplyHeaders: UpstreamHeaders
): Promise<KeeplyAttemptResult> => {
  const proxyUrl = buildProxyUrl(
    target.kind,
    target.url,
    target.headers.Referer,
    { proxy }
  )
  try {
    const response = await fetchWithHandshakeTimeout(proxyUrl, {
      headers: {
        'User-Agent': STREAM_USER_AGENT,
        Accept: '*/*',
        'Accept-Encoding': STREAM_ACCEPT_ENCODING,
        ...keeplyHeaders,
        ...(target.range ? { Range: target.range } : {}),
      },
    })
    if (response.status < 500) return { ok: true, response }
    await response.body?.cancel().catch(() => {})
    return { ok: false, status: response.status }
  } catch (error) {
    return { ok: false, status: null, cause: error }
  }
}

const fetchViaKeeply = async (target: UpstreamTarget): Promise<Response> => {
  const keeplyHeaders = getUpstreamHeaders('s1.keeply.top') ?? {}

  const primary = await attemptKeeplyProxy(PROXY_A_URL, target, keeplyHeaders)
  if (primary.ok) return primary.response

  const fallback = await attemptKeeplyProxy(PROXY_B_URL, target, keeplyHeaders)
  if (fallback.ok) return fallback.response

  const lastStatus = fallback.status ?? primary.status
  const lastCause = fallback.cause ?? primary.cause
  throw streamUpstreamError(
    lastStatus === null
      ? { url: target.url }
      : { url: target.url, status: lastStatus },
    lastCause
  )
}

const dispatchUpstreamFetch = (
  host: string,
  target: UpstreamTarget
): Promise<Response> => {
  if (isProxyHost(host)) {
    return directFetch(target.url, getUpstreamHeaders(host) ?? {}, target.range)
  }
  if (target.direct === true || target.kind === 'vtt') {
    return directFetch(target.url, target.headers, target.range)
  }
  return fetchViaKeeply(target)
}

/**
 * Fetches one upstream stream target with the decided routing.
 *
 * @param target - Resolved upstream target (URL, kind, merged headers, Range)
 * @returns The upstream response, ready for stream or rewrite handling
 * @throws {DomainError} `STREAM_HOST_NOT_ALLOWED` (allow-list miss),
 * `RANGE_NOT_SATISFIABLE` (upstream 416) or `VALIDATION_ERROR` (bad Range)
 * @throws {InfraError} `STREAM_UPSTREAM_ERROR` for any other non-OK upstream
 * response or a transport failure on both mirrors
 */
export const fetchUpstreamStream = async (
  target: UpstreamTarget
): Promise<Response> => {
  if (target.range) assertValidRangeHeader(target.range)
  const host = new URL(target.url).hostname
  assertUpstreamHostAllowed(host)
  const response = await dispatchUpstreamFetch(host, target)

  if (response.status === 416) {
    throw new DomainError(
      ErrorCodes.RANGE_NOT_SATISFIABLE,
      'Requested range not satisfiable',
      { range: target.range }
    )
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => {})
    throw streamUpstreamError({ url: target.url, status: response.status })
  }
  return response
}
