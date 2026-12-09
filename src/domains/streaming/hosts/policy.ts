/**
 * Per-host referer/origin map and allow-list — the streaming SSRF guard.
 *
 * @module domains/streaming/hosts/policy
 * @remarks
 * The map in `constants.ts` is the allow-list: a host without an entry is
 * rejected with the typed `400 STREAM_HOST_NOT_ALLOWED` BEFORE any network
 * call, so a tampered sealed blob can never point the proxy at an internal
 * address or an unrelated site (`miruro.tv` itself is deliberately absent).
 * The `episode_source.headers` jsonb merges ON TOP of the per-host defaults,
 * constrained to {@linkcode SAFE_ROW_HEADER_NAMES} so a poisoned row cannot
 * inject auth or hop-by-hop headers. Headers are consumed server-side only —
 * they are never serialized to the client.
 */
import {
  SAFE_ROW_HEADER_NAMES,
  UPSTREAM_HOST_HEADERS,
  UPSTREAM_HOST_SUFFIX_HEADERS,
} from '../constants'
import { streamHostNotAllowed } from '../errors'
import type { UpstreamHeaders } from '../types/streaming-types'

/** Lowercases and strips the port so `s1.keeply.top:443` matches the map. */
const canonicalHost = (host: string): string =>
  host.trim().toLowerCase().replace(/:\d+$/, '')

/** Rejects bare IPv4/IPv6 literals, localhost, and miruro.tv. */
const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/
const SUBDOMAIN_LABEL_PATTERN =
  /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/

const isExplicitlyBlockedHost = (host: string): boolean => {
  if (!host || host === 'localhost' || host === 'miruro.tv') return true
  if (host.includes(':') || host.startsWith('[') || host.endsWith(']')) {
    return true
  }
  return IPV4_PATTERN.test(host)
}

/**
 * Returns the per-host default headers, or `undefined` when the host is not
 * allowed (allow-list miss).
 *
 * @param host - Hostname (with optional port) from an upstream URL
 */
export const getUpstreamHeaders = (
  host: string
): UpstreamHeaders | undefined => {
  const normalized = canonicalHost(host)
  if (isExplicitlyBlockedHost(normalized)) return undefined

  if (Object.hasOwn(UPSTREAM_HOST_HEADERS, normalized)) {
    return UPSTREAM_HOST_HEADERS[normalized]
  }

  for (const [suffix, headers] of Object.entries(
    UPSTREAM_HOST_SUFFIX_HEADERS
  )) {
    if (normalized.length > suffix.length && normalized.endsWith(suffix)) {
      const subdomain = normalized.slice(0, normalized.length - suffix.length)
      if (SUBDOMAIN_LABEL_PATTERN.test(subdomain)) {
        return headers
      }
    }
  }

  return undefined
}

/**
 * Returns `true` when the upstream host passes the SSRF allow-list.
 *
 * @param host - Hostname (with optional port) from an upstream URL
 */
export const isUpstreamHostAllowed = (host: string): boolean =>
  getUpstreamHeaders(host) !== undefined

/**
 * Guards an upstream host against the allow-list.
 *
 * @param host - Hostname (with optional port) from an upstream URL
 * @returns The per-host default headers to send upstream
 * @throws {DomainError} `STREAM_HOST_NOT_ALLOWED` before any network call
 */
export const assertUpstreamHostAllowed = (host: string): UpstreamHeaders => {
  const headers = getUpstreamHeaders(host)
  if (!headers) throw streamHostNotAllowed({ host: canonicalHost(host) })
  return headers
}

/**
 * Merges the row `headers` jsonb over the per-host defaults.
 *
 * @param base - Per-host default headers for the upstream host
 * @param rowHeaders - Raw jsonb value (any shape — DB payload is defensive)
 * @returns A new merged map; keys outside {@linkcode SAFE_ROW_HEADER_NAMES}
 * and non-string values are dropped
 */
export const mergeRowHeaders = (
  base: UpstreamHeaders,
  rowHeaders: unknown
): UpstreamHeaders => {
  const merged: UpstreamHeaders = { ...base }
  if (rowHeaders === null || typeof rowHeaders !== 'object') return merged
  for (const [rawKey, value] of Object.entries(rowHeaders)) {
    const canonical = SAFE_ROW_HEADER_NAMES.find(
      (name) => name.toLowerCase() === rawKey.toLowerCase()
    )
    if (canonical && typeof value === 'string' && value.trim() !== '') {
      merged[canonical] = value
    }
  }
  return merged
}
