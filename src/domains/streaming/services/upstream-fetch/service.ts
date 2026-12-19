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
 * Hosts are not allow-listed by name (CDNs rotate): a syntactic public-host
 * guard runs before any network call, every hop is validated by
 * {@linkcode fetchFollowingSafeRedirects} (literal + DNS), and the client `Range` header is syntax-checked and passed through for byte
 * serving. Non-OK responses surface as the typed `STREAM_UPSTREAM_ERROR`
 * (503 envelope); 416 keeps the meaningful `RANGE_NOT_SATISFIABLE`.
 */
import { assertValidRangeHeader } from '@media/services/media-fetch'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import {
  streamSubtitleUnavailable,
  streamUpstreamError,
} from '@streaming/errors'
import { assertUpstreamHostAllowed, getUpstreamHeaders } from '@streaming/hosts'
import type { UpstreamTarget } from '@streaming/types/streaming-types'
import { adaptiveDirectFetch } from './adaptive-fetch'
import { directFetch } from './direct-fetch'
import { fetchViaKeeply } from './keeply-fetch'

const PROXY_HOSTS = new Set(['s1.keeply.top', 's2.keeply.top'])

const isProxyHost = (host: string): boolean => PROXY_HOSTS.has(host)

const dispatchUpstreamFetch = (
  host: string,
  target: UpstreamTarget
): Promise<Response> => {
  if (isProxyHost(host)) {
    return directFetch(target.url, getUpstreamHeaders(host) ?? {}, target.range)
  }
  if (target.direct === true || target.kind === 'vtt') {
    return getUpstreamHeaders(host) === undefined
      ? adaptiveDirectFetch(host, target)
      : directFetch(target.url, target.headers, target.range)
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
    if (target.kind === 'vtt' && response.status < 500) {
      throw streamSubtitleUnavailable({ status: response.status })
    }
    throw streamUpstreamError({ url: target.url, status: response.status })
  }
  return response
}
