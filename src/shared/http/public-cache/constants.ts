/**
 * Cache profiles for public, user-independent API responses.
 *
 * @module shared/http/public-cache/constants
 * @remarks
 * Seconds. The edge TTL (`s-maxage`) must never exceed the Dragonfly TTL of
 * the resource behind the route (`CacheTtl` in `@lib/cache/config`), so the
 * CDN never serves data older than the origin would: the smallest fresh TTL
 * in use is `CacheTtl.Medium` (3600 s).
 */

/** `Cache-Control` for responses a shared cache must not keep. */
export const NO_STORE_CACHE_CONTROL = 'no-store'

/** Named browser / edge / stale-while-revalidate windows. */
export const PUBLIC_CACHE_PROFILES = {
  /** Lists, search and the carousel: volatile, many distinct keys. */
  SHORT: { browser: 60, edge: 300, swr: 3600 },
  /** Per-id details: stable, backed by Medium/Long server caches. */
  LONG: { browser: 300, edge: 3600, swr: 86400 },
} as const
