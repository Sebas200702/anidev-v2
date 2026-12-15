/**
 * Rotating proxy pool with cooldown tracking for scraper requests.
 *
 * @module domains/search/services/image-search/proxy-pool
 */

import { readFileSync } from 'node:fs'
import { env } from '@config/env'
import { logger } from '@utils/logger-util'
import type { ProxyEntry } from './types'

const PROXY_URL_SCHEME_RE = /^(https?|socks[45]):\/\//i
const PORT_RE = /^\d+$/
const DEFAULT_COOLDOWN_MS = 60_000
const DEFAULT_MAX_ATTEMPTS = 3
const MAX_BACKOFF_EXPONENT = 5

/**
 * Parse a single proxy line into a normalized proxy URL.
 *
 * Ignores blank lines and `#` comments. Supports full URLs (`http://`,
 * `https://`, `socks4://`, `socks5://`), `host:port`, and
 * `host:port:user:pass`.
 */
export function parseProxyLine(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed || trimmed.startsWith('#')) {
    return null
  }

  if (PROXY_URL_SCHEME_RE.test(trimmed)) {
    return trimmed
  }

  const parts = trimmed.split(':')
  if (parts.length === 2) {
    const [host, port] = parts
    if (host && port && PORT_RE.test(port)) {
      return `http://${host}:${port}`
    }
    return null
  }

  if (parts.length === 4) {
    const [host, port, user, pass] = parts
    if (host && port && user && pass && PORT_RE.test(port)) {
      return `http://${user}:${pass}@${host}:${port}`
    }
    return null
  }

  return null
}

/**
 * Load and deduplicate proxy URLs from explicit options or environment config.
 *
 * Reads `PROXY_POOL_URLS` (comma/whitespace-delimited) and `PROXY_POOL_FILE`
 * (line-delimited). File read errors are logged as warnings and ignored.
 */
export function loadProxyUrlsFromConfig(options?: {
  urls?: string
  filePath?: string
}): string[] {
  const envRecord = env as Record<string, unknown>
  const rawUrls =
    options?.urls ??
    (typeof envRecord.PROXY_POOL_URLS === 'string'
      ? envRecord.PROXY_POOL_URLS
      : undefined)
  const filePath =
    options?.filePath ??
    (typeof envRecord.PROXY_POOL_FILE === 'string'
      ? envRecord.PROXY_POOL_FILE
      : undefined)

  const seen = new Set<string>()
  const addLine = (line: string) => {
    const parsed = parseProxyLine(line)
    if (parsed) {
      seen.add(parsed)
    }
  }

  if (rawUrls) {
    for (const token of rawUrls.split(/[\s,]+/)) {
      addLine(token)
    }
  }

  if (filePath) {
    try {
      const contents = readFileSync(filePath, 'utf8')
      for (const line of contents.split(/\r?\n/)) {
        addLine(line)
      }
    } catch (err) {
      logger.warn({ err, filePath }, 'Failed to read proxy pool file')
    }
  }

  return Array.from(seen)
}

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
    if (entries.length === 0) {
      return undefined
    }

    const currentTime = now()
    for (let offset = 0; offset < entries.length; offset += 1) {
      const idx = (cursor + offset) % entries.length
      const entry = entries[idx]
      if (entry && entry.cooldownUntil <= currentTime) {
        cursor = (idx + 1) % entries.length
        return entry.url
      }
    }

    // All entries are in cooldown; pick the one whose cooldown expires soonest.
    let earliestIdx = 0
    let earliestUntil = entries[0]?.cooldownUntil ?? Number.POSITIVE_INFINITY
    for (let i = 1; i < entries.length; i += 1) {
      const entry = entries[i]
      if (entry && entry.cooldownUntil < earliestUntil) {
        earliestUntil = entry.cooldownUntil
        earliestIdx = i
      }
    }

    cursor = (earliestIdx + 1) % entries.length
    return entries[earliestIdx]?.url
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
