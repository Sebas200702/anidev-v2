/**
 * Proxy list parsing and loading from environment config.
 *
 * @module domains/search/services/image-search/proxy-config
 */

import { readFileSync } from 'node:fs'
import { env } from '@config/env'
import { logger } from '@utils/logger-util'

const PROXY_URL_SCHEME_RE = /^(https?|socks[45]):\/\//i
const PORT_RE = /^\d+$/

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
