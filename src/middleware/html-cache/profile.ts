/**
 * Which cache profile a path takes.
 *
 * @module middleware/html-cache/profile
 */
import type { PublicCacheProfile } from '@http/public-cache'
import {
  ANIME_LANDING_CACHE_PROFILE,
  ANIME_LANDING_PATH,
  CALENDAR_PATHS,
  CATALOG_HTML_CACHE_PROFILE,
  CATALOG_HTML_ROOTS,
  HOME_HTML_CACHE_PROFILE,
  HOME_PATH,
  MANGA_DETAIL_PATH,
  NEWS_HTML_CACHE_PROFILE,
  NEWS_PATH,
  PARTY_LOBBY_CACHE_PROFILE,
  PARTY_LOBBY_PATH,
  STATIC_PAGE_PATHS,
  WELCOME_PATH,
} from './constants'
import { ENTITY_HTML_CACHE_PROFILE, isEntityPath } from './entity'

const isCatalogPath = (pathname: string) =>
  CATALOG_HTML_ROOTS.some(
    (root) => pathname === root || pathname.startsWith(`${root}/`)
  )

/**
 * Picks the cache profile for a path.
 *
 * @param pathname - Request pathname
 * @returns The profile, or `undefined` when the path is not cacheable HTML
 */
export const resolveHtmlCacheProfile = (
  pathname: string
): PublicCacheProfile | undefined => {
  if (pathname === HOME_PATH || pathname === WELCOME_PATH) {
    return HOME_HTML_CACHE_PROFILE
  }
  if (pathname === ANIME_LANDING_PATH) return ANIME_LANDING_CACHE_PROFILE
  if ((CALENDAR_PATHS as readonly string[]).includes(pathname)) {
    return ANIME_LANDING_CACHE_PROFILE
  }
  if ((STATIC_PAGE_PATHS as readonly string[]).includes(pathname)) {
    return CATALOG_HTML_CACHE_PROFILE
  }
  if (NEWS_PATH.test(pathname)) return NEWS_HTML_CACHE_PROFILE
  if (pathname === PARTY_LOBBY_PATH) return PARTY_LOBBY_CACHE_PROFILE
  if (isEntityPath(pathname)) return ENTITY_HTML_CACHE_PROFILE
  if (isCatalogPath(pathname)) return CATALOG_HTML_CACHE_PROFILE
  if (MANGA_DETAIL_PATH.test(pathname)) {
    return CATALOG_HTML_CACHE_PROFILE
  }
  return undefined
}
