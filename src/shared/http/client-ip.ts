/**
 * Single source of truth for resolving the visitor IP.
 *
 * @module shared/http/client-ip
 */

/**
 * Resolves the visitor IP from proxy headers.
 *
 * @remarks
 * `cf-connecting-ip` wins: behind Cloudflare, `x-forwarded-for` carries
 * edge-server IPs that rotate per connection and are shared across unrelated
 * visitors. Then `x-forwarded-for` (first hop) and `x-real-ip`.
 *
 * @param headers - Request headers
 * @returns The client IP, or loopback when no header is present
 */
export const getClientIpFromHeaders = (headers: Headers): string =>
  headers.get('cf-connecting-ip') ||
  (headers.get('x-forwarded-for') ?? '').split(',')[0].trim() ||
  headers.get('x-real-ip') ||
  '127.0.0.1'
