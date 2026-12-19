/**
 * Keeply proxy transport for HLS targets: s1 then s2 serve-time fallback.
 *
 * @module domains/streaming/services/upstream-fetch/keeply-fetch
 */
import { buildProxyUrl } from '@streaming/crypto'
import {
  PROXY_A_URL,
  PROXY_B_URL,
  STREAM_ACCEPT_ENCODING,
  STREAM_USER_AGENT,
} from '@streaming/constants'
import { streamUpstreamError } from '@streaming/errors'
import { getUpstreamHeaders } from '@streaming/hosts'
import type {
  UpstreamHeaders,
  UpstreamTarget,
} from '@streaming/types/streaming-types'
import { fetchWithHandshakeTimeout } from './direct-fetch'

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

export const fetchViaKeeply = async (
  target: UpstreamTarget
): Promise<Response> => {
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
