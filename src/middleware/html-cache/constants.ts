/**
 * Constants of the anonymous catalog HTML edge cache.
 *
 * @module middleware/html-cache/constants
 */
import type { PublicCacheProfile } from '@http/public-cache'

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
  '/partials/anime',
  '/partials/home',
  '/search',
] as const

/** Static content pages (footer links), matched exactly. */
export const STATIC_PAGE_PATHS = [
  '/about',
  '/faq',
  '/docs',
  '/contact',
  '/privacy',
  '/terms',
  '/manga',
  '/showcase',
  '/design-system',
] as const

/** The home page path, matched exactly. */
export const HOME_PATH = '/'

/** The product landing: it rotates like the home, so it takes its profile. */
export const WELCOME_PATH = '/welcome'

/**
 * Home is randomized per request, so every visitor shares one layout for the
 * edge window (user decision: 1 hour). A short browser `max-age` lets
 * `<ClientRouter />` hover prefetch hit browser cache across all browsers while
 * user state hydrates client-side via `anidev:shell:v1`.
 */
export const HOME_HTML_CACHE_PROFILE: PublicCacheProfile = {
  browser: 30,
  edge: 3600,
  swr: 300,
}

/**
 * Catalog listings and static pages share a 1-hour edge window with 24-hour SWR.
 * A 60-second browser `max-age` lets `<ClientRouter />` hover prefetch and
 * revisits hit browser cache while user state hydrates client-side.
 */
export const CATALOG_HTML_CACHE_PROFILE: PublicCacheProfile = {
  browser: 60,
  edge: 3600,
  swr: 86400,
}

/**
 * The party lobby, matched exactly: rooms (`/party/:code`) are never cached,
 * nor is the lobby with `?code=`, which needs the session and redirects.
 */
export const PARTY_LOBBY_PATH = '/party'

/** The lobby lists the open rooms, so it is kept for a minute. */
export const PARTY_LOBBY_CACHE_PROFILE: PublicCacheProfile = {
  browser: 30,
  edge: 60,
  swr: 60,
}

/** The anime landing, matched exactly. */
export const ANIME_LANDING_PATH = '/anime'

/**
 * The anime landing lists what airs today in Japan: the page carries today and
 * tomorrow, so the edge may not keep a copy past a short stale window.
 */
export const ANIME_LANDING_CACHE_PROFILE: PublicCacheProfile = {
  browser: 60,
  edge: 3600,
  swr: 300,
}

/**
 * The news landing and articles. The review queue (`/news/review/**`) is
 * private: it takes no profile, so its session is resolved and nothing public
 * is stamped on it.
 */
export const NEWS_PATH = /^\/news(?!\/review(?:\/|$))(?:\/.*)?$/

/**
 * A correction must show soon, and saving an article only clears Dragonfly, so
 * the edge keeps news pages for 15 minutes.
 */
export const NEWS_HTML_CACHE_PROFILE: PublicCacheProfile = {
  browser: 60,
  edge: 900,
  swr: 300,
}

/**
 * The calendar and the partial its season list loads. "Today", "Now" and the
 * countdown are computed in the browser from Japan data, so it takes the same
 * short window as the anime landing.
 */
export const CALENDAR_PATHS = [
  '/calendar',
  '/partials/calendar/season',
] as const

/**
 * `Cache-Control` for non-sensitive authenticated HTML responses.
 * Uses `private, no-cache` instead of `private, no-store` so CDNs/shared
 * proxies never cache it while browsers preserve BFCache on Back/Forward.
 */
export const PRIVATE_HTML_CACHE_CONTROL = 'private, no-cache'

/**
 * Manga detail and tab pages (`/manga/:malId[/:slug[/:tab]]`). The chapter
 * reader (`/manga/:malId/chapter/**`) is excluded: its HTML varies by the
 * `manga-language` cookie and numbered chapter ids.
 */
export const MANGA_DETAIL_PATH = /^\/manga\/\d+(?:\/(?!chapter(?:\/|$)).*)?$/

/**
 * Cookie that makes a manga page vary per reader (chapter language), so
 * requests carrying it are never cached. `?lang=` is part of the cache key.
 */
export { MANGA_LANGUAGE_COOKIE as MANGA_VARY_COOKIE } from '@manga/utils/manga-language-preference'

/**
 * `Cache-Tag` value stamped on every edge-cacheable HTML response. The deploy
 * workflow purges this tag after a release so Cloudflare never serves cached
 * HTML that references deleted hashed assets, while immutable `/_astro/*`
 * assets stay cached.
 */
export const HTML_CACHE_TAG = 'html'
