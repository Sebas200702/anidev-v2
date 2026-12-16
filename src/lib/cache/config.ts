/**
 * @module lib/cache/config
 *
 * Canonical Redis key prefixes and TTL presets for domain cache layers.
 * Centralizes naming conventions so invalidation, observability, and new
 * cache modules stay consistent across anime, music, and user resources.
 *
 * @remarks
 * Prefix values are concatenated with domain-specific suffixes (e.g. MAL id)
 * at call sites. TTL enum values are in **seconds** as required by Redis
 * `EX` expiry options.
 *
 * @see {@link module:lib/cache/cache-store} for functions that consume TTL values
 * @see {@link CacheKeyPrefix} for namespaced key roots
 * @see {@link CacheTtl} for standard expiry durations
 */

export { CACHE_VERSIONS } from './versions'
export type { CacheVersionName } from './versions'
export { CacheKeyPrefix } from './key-prefixes'
export { CacheTtl } from './ttl'
