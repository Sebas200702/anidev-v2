import { readFileSync } from 'node:fs'
import { computeImageHashes } from '../../src/lib/image-hash'
import type { Result } from './types'
import { reducedVariantUrl } from './variant'

const FETCH_TIMEOUT_MS = 20_000
const ATTEMPTS = 3

export const proxies = process.env.PROXY_FILE
  ? readFileSync(process.env.PROXY_FILE, 'utf8')
      .split(/\s+/)
      .filter(Boolean)
      .map((line) => `http://${line}`)
  : []
let nextProxy = 0
const takeProxy = () =>
  proxies.length ? proxies[nextProxy++ % proxies.length] : undefined

/** One download + hash attempt; `retry` marks a transient failure. */
const attempt = async (src: string): Promise<Result & { retry?: boolean }> => {
  try {
    const res = await fetch(src, {
      proxy: takeProxy(),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    } as RequestInit)
    if (res.status === 404 || res.status === 410)
      return { ok: false, error: `http ${res.status}` }
    if (!res.ok) return { ok: false, error: `http ${res.status}`, retry: true }
    const bytes = new Uint8Array(await res.arrayBuffer())
    try {
      const h = await computeImageHashes(bytes)
      return { ok: true, ...h, size: bytes.byteLength }
    } catch {
      return { ok: false, error: 'undecodable image' }
    }
  } catch (e) {
    return { ok: false, error: `fetch: ${(e as Error).name}`, retry: true }
  }
}

const withRetries = async (url: string) => {
  let last: Result & { retry?: boolean } = { ok: false, error: 'no attempt' }
  for (let i = 0; i < ATTEMPTS; i++) {
    last = await attempt(url)
    if (!last.retry) break
  }
  return last
}

const MISSING = new Set(['http 403', 'http 404'])

/**
 * Hashes `src`. With `reduced`, downloads the smaller variant first and falls
 * back once to the original on 403/404 (the stored `src` stays the catalog URL).
 */
export const hashOne = async (
  src: string,
  reduced = false
): Promise<Result> => {
  const small = reduced ? reducedVariantUrl(src) : src
  const first = await withRetries(small)
  if (first.ok || small === src) return first
  if (!first.ok && MISSING.has(first.error)) return withRetries(src)
  return first
}
