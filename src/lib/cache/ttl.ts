/**
 * @module lib/cache/ttl
 *
 * Standard cache expiry presets, in seconds (Redis `EX`).
 */

/**
 * Standard cache TTL values in seconds for Redis `EX` expiry.
 *
 * @remarks
 * Choose shorter TTLs for frequently mutating data; longer for stable catalog
 * metadata. Values are numeric enum members usable directly in `cacheSet`.
 */
export enum CacheTtl {
  /** 300 seconds (5 minutes). Use for highly volatile or user-specific slices. */
  VeryShort = 300,

  /** 1800 seconds (30 minutes). Use for list pages with moderate update frequency. */
  Short = 1800,

  /** 3600 seconds (1 hour). Default for standard detail cache entries. */
  Medium = 3600,

  /** 86400 seconds (24 hours). Use for stable taxonomy or rarely edited records. */
  Long = 86400,

  /** 604800 seconds (7 days). Use for immutable or bulk-imported catalog blobs. */
  VeryLong = 604800,

  /** 2592000 seconds (30 days). Use for the last-known-good snapshot produced by `withStaleCache`. */
  Stale = 2592000,
}
