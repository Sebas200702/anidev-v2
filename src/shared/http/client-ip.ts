/**
 * Single source of truth for resolving the visitor IP.
 *
 * @module shared/http/client-ip
 */

import { isIP } from 'node:net'

const FALLBACK_IP = '127.0.0.1'

/** Returns the trimmed value only when it is a literal IPv4/IPv6 address. */
const toIp = (value: string | null | undefined): string | null => {
  const candidate = value?.trim()
  return candidate && isIP(candidate) !== 0 ? candidate : null
}

/**
 * Resolves the visitor IP from proxy headers.
 *
 * @remarks
 * `cf-connecting-ip` wins: behind Cloudflare, `x-forwarded-for` carries
 * edge-server IPs that rotate per connection and are shared across unrelated
 * visitors. Then `x-forwarded-for` (first hop) and `x-real-ip`.
 *
 * Each candidate must be a literal IP; anything else (free text, oversized
 * values) is skipped, so callers that key rate limits on the result never get
 * an attacker-chosen string. The headers are only trustworthy when the origin
 * is reachable solely through Cloudflare/Traefik, which this function cannot
 * verify.
 *
 * @param headers - Request headers
 * @returns The client IP, or loopback when no header holds a valid IP
 */
export const getClientIpFromHeaders = (headers: Headers): string =>
  toIp(headers.get('cf-connecting-ip')) ??
  toIp((headers.get('x-forwarded-for') ?? '').split(',')[0]) ??
  toIp(headers.get('x-real-ip')) ??
  FALLBACK_IP
