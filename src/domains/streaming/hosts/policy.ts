/**
 * Upstream host policy — the streaming SSRF guard.
 *
 * @module domains/streaming/hosts/policy
 * @remarks
 * Provider CDNs rotate their hostnames constantly, so hosts are NOT allow-listed
 * by name. A host is accepted when it is a syntactically public DNS name (no
 * IP literal, `localhost`, single-label or internal suffix, and never
 * `miruro.tv` itself); the network-level guard then runs on every hop in
 * `fetchFollowingSafeRedirects` (`assertSafeExternalUrlResolved`: literal + DNS
 * resolution against private, loopback and link-local ranges). URLs are signed
 * and bound to a stored source, so a client cannot choose a host.
 *
 * The map in `constants.ts` is only a set of TUNED referer/origin defaults for
 * hosts measured so far; an unknown host starts with the row headers and the
 * fetch layer learns what it needs. The cached source `headers` merge
 * ON TOP of the defaults, constrained to {@linkcode SAFE_ROW_HEADER_NAMES} so a
 * poisoned row cannot inject auth or hop-by-hop headers. Headers are consumed
 * server-side only — they are never serialized to the client.
 */
import {
  SAFE_ROW_HEADER_NAMES,
  UPSTREAM_HOST_HEADERS,
  UPSTREAM_HOST_SUFFIX_HEADERS,
} from '@streaming/constants'
import { streamHostNotAllowed } from '@streaming/errors'
import type { UpstreamHeaders } from '@streaming/types/streaming-types'

/**
 * Lowercases and strips the port and one trailing root dot, so
 * `s1.keeply.top:443` matches the map and `localhost.` is judged as `localhost`.
 */
const canonicalHost = (host: string): string =>
  host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '')

/** Rejects bare IPv4/IPv6 literals, localhost, and miruro.tv. */
const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/
const SUBDOMAIN_LABEL_PATTERN =
  /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/

const INTERNAL_SUFFIXES = [
  '.local',
  '.localhost',
  '.internal',
  '.lan',
  '.home.arpa',
  '.test',
  '.invalid',
  '.onion',
] as const

const MAX_HOSTNAME_LENGTH = 253

const isExplicitlyBlockedHost = (host: string): boolean => {
  if (!host || host === 'localhost' || host === 'miruro.tv') return true
  if (host.includes(':') || host.startsWith('[') || host.endsWith(']')) {
    return true
  }
  return IPV4_PATTERN.test(host)
}

/**
 * Whether `host` is a syntactically public DNS name the proxy may contact.
 *
 * @remarks Syntax only: resolution against private ranges happens per hop in
 * the fetch layer, so this never trusts a name that merely looks public.
 */
export const isSafePublicHostname = (host: string): boolean => {
  const normalized = canonicalHost(host)
  if (isExplicitlyBlockedHost(normalized)) return false
  if (normalized.length > MAX_HOSTNAME_LENGTH) return false
  if (!normalized.includes('.')) return false
  if (INTERNAL_SUFFIXES.some((suffix) => normalized.endsWith(suffix))) {
    return false
  }
  return SUBDOMAIN_LABEL_PATTERN.test(normalized)
}

/**
 * Returns the TUNED per-host default headers, or `undefined` when the host has
 * no measured entry (it may still be allowed: see {@linkcode isUpstreamHostAllowed}).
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
 * Returns `true` when the upstream host may be contacted (public DNS name).
 *
 * @param host - Hostname (with optional port) from an upstream URL
 */
export const isUpstreamHostAllowed = (host: string): boolean =>
  isSafePublicHostname(host)

/**
 * Guards an upstream host and returns its base headers.
 *
 * @param host - Hostname (with optional port) from an upstream URL
 * @returns The tuned default headers, or `{}` for an unmeasured public host
 * @throws {DomainError} `STREAM_HOST_NOT_ALLOWED` before any network call when
 * the host is an IP literal, `localhost`, an internal name or `miruro.tv`
 */
export const assertUpstreamHostAllowed = (host: string): UpstreamHeaders => {
  if (!isSafePublicHostname(host)) {
    throw streamHostNotAllowed({ host: canonicalHost(host) })
  }
  return getUpstreamHeaders(host) ?? {}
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
