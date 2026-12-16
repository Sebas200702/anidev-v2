/**
 * Constants of the anonymous catalog HTML edge cache.
 *
 * @module middleware/html-cache/constants
 */
import type { PublicCacheProfile } from '@http/public-cache'
import { MANGA_LANGUAGE_COOKIE } from '@manga/utils/manga-language-preference'

/**
 * Page route roots whose HTML is user-independent for anonymous visitors.
 * Manga is handled separately by {@link MANGA_DETAIL_PATH}.
 */
export const CATALOG_HTML_ROOTS = [
  '/anime',
  '/character',
  '/staff',
  '/studio',
  '/magazine',
  '/artist',
  '/music',
] as const

/** Static content pages (footer links), matched exactly. */
export const STATIC_PAGE_PATHS = [
  '/about',
  '/faq',
  '/docs',
  '/contact',
  '/privacy',
  '/terms',
] as const

/** The home page path, matched exactly. */
export const HOME_PATH = '/'

/**
 * Home is randomized per request, so every anonymous visitor shares one
 * layout for the edge window (user decision: 1 hour).
 */
export const HOME_HTML_CACHE_PROFILE: PublicCacheProfile = {
  browser: 60,
  edge: 3600,
  swr: 300,
}

/**
 * Catalog pages use the `LONG` profile (edge 1 h): catalog data rarely
 * changes and the detail services cache it for at least that long.
 */
export const CATALOG_HTML_PROFILE_NAME = 'LONG'

/**
 * Manga detail and tab pages (`/manga/:malId[/:slug[/:tab]]`). The chapter
 * reader (`/manga/:malId/chapter/**`) is excluded: it embeds signed URLs.
 */
export const MANGA_DETAIL_PATH = /^\/manga\/\d+(?:\/(?!chapter(?:\/|$)).*)?$/

/**
 * Cookie that makes a manga page vary per reader (chapter language), so
 * requests carrying it are never cached. `?lang=` is part of the cache key.
 */
export const MANGA_VARY_COOKIE = MANGA_LANGUAGE_COOKIE
