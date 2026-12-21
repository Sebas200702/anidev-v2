/**
 * Rotating proxy pool with cooldown tracking for scraper requests.
 *
 * @module domains/search/services/image-search/proxy-pool
 */

import { loadProxyUrlsFromConfig } from './proxy-config'
import { pickProxyIndex } from './proxy-select'
import type { ProxyEntry } from './types'

export { loadProxyUrlsFromConfig, parseProxyLine } from './proxy-config'

const DEFAULT_COOLDOWN_MS = 60_000
const DEFAULT_MAX_ATTEMPTS = 3
const MAX_BACKOFF_EXPONENT = 5

export type ProxyPool = ReturnType<typeof createProxyPool>

/**
 * Create a round-robin proxy pool with exponential failure cooldowns.
 */
export function createProxyPool(
  urls: string[],
  options?: { cooldownMs?: number; now?: () => number }
) {
  const cooldownMs = options?.cooldownMs ?? DEFAULT_COOLDOWN_MS
  const now = options?.now ?? (() => Date.now())

  const entries: ProxyEntry[] = Array.from(
    new Set(urls.map((u) => u.trim()).filter(Boolean))
  ).map((url) => ({
    url,
    cooldownUntil: 0,
    failures: 0,
  }))

  let cursor = 0

  function size(): number {
    return entries.length
  }

  function next(): string | undefined {
    const idx = pickProxyIndex(entries, cursor, now())
    if (idx < 0) {
      return undefined
    }
    cursor = (idx + 1) % entries.length
    return entries[idx]?.url
  }

  function markFailure(proxyUrl: string): void {
    const entry = entries.find((item) => item.url === proxyUrl)
    if (!entry) {
      return
    }
    entry.failures += 1
    const exponent = Math.min(entry.failures - 1, MAX_BACKOFF_EXPONENT)
    entry.cooldownUntil = now() + cooldownMs * 2 ** exponent
  }

  function markSuccess(proxyUrl: string): void {
    const entry = entries.find((item) => item.url === proxyUrl)
    if (!entry) {
      return
    }
    entry.failures = 0
    entry.cooldownUntil = 0
  }

  async function runWithRotation<T>(
    fn: (proxyUrl: string | undefined) => Promise<T>,
    runOptions?: {
      maxAttempts?: number
      shouldRotate?: (error: unknown) => boolean
    }
  ): Promise<T> {
    if (entries.length === 0) {
      return fn(undefined)
    }

    const maxAttempts = Math.max(
      1,
      Math.min(runOptions?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS, entries.length)
    )
    const shouldRotate = runOptions?.shouldRotate ?? (() => true)
    const tried = new Set<string>()
    let lastError: unknown

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      let candidate = next()
      if (candidate && tried.has(candidate)) {
        const untried = entries.find((entry) => !tried.has(entry.url))
        if (untried) {
          candidate = untried.url
        }
      }

      if (candidate) {
        tried.add(candidate)
      }

      try {
        const result = await fn(candidate)
        if (candidate) {
          markSuccess(candidate)
        }
        return result
      } catch (err) {
        lastError = err
        if (candidate) {
          markFailure(candidate)
        }
        if (!shouldRotate(err) || attempt === maxAttempts - 1) {
          throw err
        }
      }
    }

    throw lastError
  }

  return {
    size,
    next,
    markFailure,
    markSuccess,
    runWithRotation,
  }
}

let cachedScraperProxyPool: ProxyPool | null = null

/**
 * Return the lazily initialized singleton proxy pool for scraper layers.
 */
export function getScraperProxyPool(): ProxyPool {
  if (!cachedScraperProxyPool) {
    cachedScraperProxyPool = createProxyPool(loadProxyUrlsFromConfig())
  }
  return cachedScraperProxyPool
}
