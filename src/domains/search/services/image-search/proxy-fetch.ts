/**
 * Proxy-aware fetch wrapper using undici ProxyAgent with Bun native fallback.
 *
 * @module domains/search/services/image-search/proxy-fetch
 */

import type { ProxyFetcher } from './types'

/**
 * Perform an HTTP fetch, optionally routing through `proxyUrl`.
 *
 * Uses `undici.ProxyAgent` when available and falls back to Bun's native
 * `{ proxy }` fetch option if `undici` cannot be imported.
 */
export const proxyFetch: ProxyFetcher = async (url, init, proxyUrl) => {
  if (!proxyUrl) {
    return fetch(url, init)
  }

  try {
    const { ProxyAgent } = await import('undici')
    const agent = new ProxyAgent(proxyUrl)
    return await fetch(url, { ...init, dispatcher: agent } as RequestInit)
  } catch {
    return fetch(url, { ...init, proxy: proxyUrl } as RequestInit)
  }
}
