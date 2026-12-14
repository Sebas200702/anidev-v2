/**
 * Constants of the anonymous catalog HTML edge cache.
 *
 * @module middleware/html-cache/constants
 */
import type { PublicCacheProfile } from '@http/public-cache'

/**
 * Page route roots whose HTML is user-independent for anonymous visitors.
 * `/manga` is excluded on purpose: it varies by `?lang=` and a language cookie.
 */
export const CATALOG_HTML_ROOTS = [
  '/anime',
  '/character',
  '/staff',
  '/studio',
  '/magazine',
  '/artist',
  '/music',
  '/search',
] as const

/** The home page path, matched exactly. */
export const HOME_PATH = '/'

/**
 * Home is randomized per request, so every anonymous visitor shares one
 * layout for the edge window (user decision: 10-15 minutes).
 */
export const HOME_HTML_CACHE_PROFILE: PublicCacheProfile = {
  browser: 60,
  edge: 600,
  swr: 300,
}

/** Catalog pages: `SHORT` edge (300 s) stays under their Dragonfly TTL. */
export const CATALOG_HTML_PROFILE_NAME = 'SHORT'
