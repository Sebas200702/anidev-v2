/**
 * Syntactic public-hostname checks for the streaming SSRF guard (syntax only;
 * DNS resolution is checked per hop in the fetch layer).
 *
 * @module domains/streaming/hosts/host-syntax
 */

/**
 * Lowercases and strips the port and one trailing root dot, so
 * `s1.keeply.top:443` matches the map and `localhost.` is judged as `localhost`.
 */
export const canonicalHost = (host: string): string =>
  host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '')

/** Rejects bare IPv4/IPv6 literals, localhost, and miruro.tv. */
const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/
export const SUBDOMAIN_LABEL_PATTERN =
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

export const isExplicitlyBlockedHost = (host: string): boolean => {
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
