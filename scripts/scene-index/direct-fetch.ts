/**
 * `--direct`: fetches HLS segments straight from the upstream CDN instead of
 * through the dev server's `/api/stream` proxy.
 *
 * @module scripts/scene-index/direct-fetch
 *
 * @remarks
 * A rewritten segment URL (`/api/stream/{ref}/{exp}/{hmac}/{kind}/{blob}`)
 * unseals to its upstream URL exactly as the proxy does; providers that ride
 * the keeply proxy go to `s1`/`s2.keeply.top` with the sealed referer, others
 * go to the CDN with the per-host Referer/Origin defaults and the proxy's
 * User-Agent. Per-host concurrency is limited and halves on 429/403/5xx
 * (exponential backoff with jitter). A host that keeps answering 403 falls
 * back to the proxy for 5 minutes (logged once). Row-level header overrides
 * and signing-only sources are not reproduced: those requests fall back too.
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
import { acquire, release } from './direct-limiter'

const SUB_REQUEST =
  /\/api\/stream\/([^/]+)\/\d+\/[0-9a-f]{64}\/(pl|seg)\/([A-Za-z0-9_-]+)(?:\?.*)?$/
const ATTEMPTS = 6
const PROXY_ONLY_MS = 5 * 60_000
const proxyOnly = new Map<string, number>()
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

interface Target {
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

const targetOf = async (url: string): Promise<Target | null> => {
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

/**
 * Bytes of `url` fetched directly, or `null` when the caller must use the
 * proxy (not a rewritten sub-request, unsupported source, or host fallback).
 */
export const directBytes = async (url: string): Promise<Uint8Array | null> => {
  const target = await targetOf(url)
  if (!target || (proxyOnly.get(target.host) ?? 0) > Date.now()) return null
  let denied = 0
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    await acquire(target.host)
    let status = 0
    let buf: Uint8Array | null = null
    try {
      for (const c of target.candidates) {
        const res = await fetch(c.url, {
          headers: c.headers,
          signal: AbortSignal.timeout(60_000),
        })
        status = res.status
        if (res.ok) {
          buf = new Uint8Array(await res.arrayBuffer())
          break
        }
        await res.body?.cancel().catch(() => {})
        if (res.status < 500 && !(target.ladder && res.status === 403)) break
      }
    } catch {
      status = 0
    }
    if (buf) {
      release(target.host, { bytes: buf.length })
      return buf
    }
    release(target.host, 'error')
    if (status === 403) denied++
    if (denied >= 3) break
    await sleep(
      Math.min(30_000, 500 * 2 ** attempt) * (0.5 + Math.random() / 2)
    )
  }
  if (denied >= 3) {
    console.error(`[direct] ${target.host} keeps answering 403: proxy fallback`)
    proxyOnly.set(target.host, Date.now() + PROXY_ONLY_MS)
    return null
  }
  throw new Error(`direct fetch failed ${url.slice(-60)}`)
}
