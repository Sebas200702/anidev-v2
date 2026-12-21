/**
 * Where a rewritten stream URL really lives (`--direct`): the upstream URLs
 * to try and the headers of each, resolved like the app's stream proxy does.
 *
 * @module scripts/scene-index/direct-target
 */
import {
  PROXY_A_URL,
  PROXY_B_URL,
  STREAM_USER_AGENT,
  UPSTREAM_REFERER_CANDIDATES,
} from '../../src/domains/streaming/constants'
import { buildProxyUrl } from '../../src/domains/streaming/crypto'
import {
  assertUpstreamHostAllowed,
  getUpstreamHeaders,
  mergeRowHeaders,
} from '../../src/domains/streaming/hosts'
import {
  resolveProviderStrategy,
  resolveSealedUrl,
} from '../../src/domains/streaming/providers'
import { episodeSourceRepository } from '../../src/domains/streaming/repositories/episode-source'
import { parseSourceRef } from '../../src/domains/streaming/source-ref'

const SUB_REQUEST =
  /\/api\/stream\/([^/]+)\/\d+\/[0-9a-f]{64}\/(pl|seg)\/([A-Za-z0-9_-]+)(?:\?.*)?$/

export interface Target {
  /** Candidate URLs in order (keeply: s1 then s2), with their headers. */
  candidates: { url: string; headers: Record<string, string> }[]
  /** Host key for limiting and the fallback memory. */
  host: string
  /** Direct CDN fetch: try the next profile on a 403 too. */
  ladder?: boolean
}

/** Row `headers` of a cached source (the proxy merges them over the host defaults). */
const rowHeaders = new Map<string, Promise<unknown>>()
const rowHeadersOf = (ref: string): Promise<unknown> => {
  if (!rowHeaders.has(ref))
    rowHeaders.set(
      ref,
      episodeSourceRepository
        .getEpisodeSourceById(ref)
        .then((row) => row?.headers)
        .catch(() => undefined)
    )
  return rowHeaders.get(ref) as Promise<unknown>
}

/** Playlist entries that are already keeply URLs: fetched as they are, s1 <-> s2 as mirror. */
const keeplyTarget = (url: string): Target | null => {
  const host = new URL(url).hostname
  if (host !== 's1.keeply.top' && host !== 's2.keeply.top') return null
  const mirror = url.replace(
    host,
    host === 's1.keeply.top' ? 's2.keeply.top' : 's1.keeply.top'
  )
  const headers = {
    'User-Agent': STREAM_USER_AGENT,
    Accept: '*/*',
    ...(getUpstreamHeaders('s1.keeply.top') ?? {}),
  }
  return {
    host,
    candidates: [url, mirror].map((u) => ({ url: u, headers })),
  }
}

export const targetOf = async (url: string): Promise<Target | null> => {
  const keeply = keeplyTarget(url)
  if (keeply) return keeply
  const m = SUB_REQUEST.exec(url)
  if (!m) return null
  const [, ref, kind, blob] = m
  try {
    const upstream = resolveSealedUrl(blob)
    const host = new URL(upstream).hostname
    const headers = mergeRowHeaders(
      assertUpstreamHostAllowed(host),
      await rowHeadersOf(ref)
    )
    const base = { 'User-Agent': STREAM_USER_AGENT, Accept: '*/*' }
    const provider = parseSourceRef(ref)?.provider
    if (resolveProviderStrategy(provider).usesKeeplyProxy) {
      const keeply = getUpstreamHeaders('s1.keeply.top') ?? {}
      return {
        host: 's1.keeply.top',
        candidates: [PROXY_A_URL, PROXY_B_URL].map((proxy) => ({
          url: buildProxyUrl(kind as 'pl' | 'seg', upstream, headers.Referer, {
            proxy,
          }),
          headers: { ...base, ...keeply },
        })),
      }
    }
    const origin =
      headers.Origin ??
      (headers.Referer ? new URL(headers.Referer).origin : undefined)
    const profiles = [
      { ...headers, ...(origin ? { Origin: origin } : {}) },
      // Host without a measured entry: the proxy tries trusted referers on 403.
      ...(getUpstreamHeaders(host)
        ? []
        : UPSTREAM_REFERER_CANDIDATES.map((o) => ({
            Referer: `${o}/`,
            Origin: o,
          }))),
    ]
    return {
      host,
      ladder: true,
      candidates: profiles.map((p) => ({
        url: upstream,
        headers: { ...base, ...p },
      })),
    }
  } catch (e) {
    if (process.env.DIRECT_DEBUG) console.error('[direct] target', e)
    return null
  }
}
