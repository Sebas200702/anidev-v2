/**
 * Constants for the trailing-slash redirect.
 *
 * @module middleware/trailing-slash/constants
 */

/** Path prefixes that never redirect (APIs, assets, generated files). */
export const TRAILING_SLASH_EXCLUDED_PREFIXES = [
  '/api/',
  '/media/',
  '/og/',
  '/_astro/',
  '/_image',
  '/sitemaps/',
] as const

/** A 301 is cacheable and user-independent. */
export const TRAILING_SLASH_CACHE_CONTROL = 'public, max-age=3600'
