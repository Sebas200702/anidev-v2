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
import { acquire, release } from './direct-limiter'
import { targetOf } from './direct-target'

const ATTEMPTS = 6
const PROXY_ONLY_MS = 5 * 60_000
const proxyOnly = new Map<string, number>()
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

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
