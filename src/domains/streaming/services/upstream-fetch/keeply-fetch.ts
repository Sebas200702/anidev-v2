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
import { KEEPLY_MIRROR_COOLDOWN_MS } from './constants'
import { fetchWithHandshakeTimeout } from './direct-fetch'

const mirrorCoolingUntil = new Map<string, number>()

/** Test hook: clears keeply mirror cooldown state. */
export const resetKeeplyHealthForTests = (): void => {
  mirrorCoolingUntil.clear()
}

const orderedMirrors = (now: number): string[] => {
  const ready: string[] = []
  const cooling: string[] = []
  for (const mirror of [PROXY_A_URL, PROXY_B_URL]) {
    const until = mirrorCoolingUntil.get(mirror)
    if (until !== undefined && until > now) cooling.push(mirror)
    else ready.push(mirror)
  }
  return [...ready, ...cooling]
}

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
      signal: target.signal,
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

/**
 * Fetches an HLS target through the keeply mirrors, s1 → s2.
 *
 * @remarks Fallback is decided at serve time: a transport failure or a 5xx on
 * one mirror retries the same build against the other, and the failing mirror
 * goes last for {@link KEEPLY_MIRROR_COOLDOWN_MS}. A caller abort neither
 * retries nor cools a mirror. A 4xx is returned without wasting the second
 * mirror. The referer sealed into the URL is the upstream host's merged
 * referer; the request headers to the keeply host itself are the keeply map
 * defaults.
 */
export const fetchViaKeeply = async (
  target: UpstreamTarget
): Promise<Response> => {
  const keeplyHeaders = getUpstreamHeaders('s1.keeply.top') ?? {}
  const [first, second] = orderedMirrors(Date.now())

  const primary = await attemptKeeplyProxy(first, target, keeplyHeaders)
  if (primary.ok) return primary.response
  if (target.signal?.aborted) {
    throw streamUpstreamError({ url: target.url }, primary.cause)
  }
  mirrorCoolingUntil.set(first, Date.now() + KEEPLY_MIRROR_COOLDOWN_MS)

  const fallback = await attemptKeeplyProxy(second, target, keeplyHeaders)
  if (fallback.ok) {
    mirrorCoolingUntil.delete(second)
    return fallback.response
  }
  if (!target.signal?.aborted) {
    mirrorCoolingUntil.set(second, Date.now() + KEEPLY_MIRROR_COOLDOWN_MS)
  }

  const lastStatus = fallback.status ?? primary.status
  const lastCause = fallback.cause ?? primary.cause
  throw streamUpstreamError(
    lastStatus === null
      ? { url: target.url }
      : { url: target.url, status: lastStatus },
    lastCause
  )
}
