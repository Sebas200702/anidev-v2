/**
 * Edge caching of anonymous catalog HTML.
 *
 * @module middleware/html-cache/service
 * @remarks
 * Cloudflare only caches these paths for requests without a session cookie
 * and defers to the origin `Cache-Control`, so this header is the single
 * switch. Manga pages are skipped when the language cookie is sent.
 * Authenticated requests, non-`GET`, non-`200`, non-HTML responses and
 * responses that already carry a `Cache-Control` are returned untouched.
 */
import { PUBLIC_CACHE_PROFILES, applyPublicCache } from '@http/public-cache'
import type { PublicCacheProfile } from '@http/public-cache'
import {
  CATALOG_HTML_PROFILE_NAME,
  CATALOG_HTML_ROOTS,
  HOME_HTML_CACHE_PROFILE,
  HOME_PATH,
  MANGA_DETAIL_PATH,
  MANGA_VARY_COOKIE,
  STATIC_PAGE_PATHS,
} from './constants'
import type { HtmlCacheRequest } from './types'

const isCatalogPath = (pathname: string) =>
  CATALOG_HTML_ROOTS.some(
    (root) => pathname === root || pathname.startsWith(`${root}/`)
  )

const hasCookie = (cookieHeader: string | null | undefined, name: string) =>
  cookieHeader
    ?.split(';')
    .some((pair) => pair.split('=', 1)[0].trim() === name) ?? false

/**
 * Picks the cache profile for a path.
 *
 * @param pathname - Request pathname
 * @returns The profile, or `undefined` when the path is not cacheable HTML
 */
export const resolveHtmlCacheProfile = (
  pathname: string
): PublicCacheProfile | undefined => {
  if (pathname === HOME_PATH) return HOME_HTML_CACHE_PROFILE
  if ((STATIC_PAGE_PATHS as readonly string[]).includes(pathname)) {
    return PUBLIC_CACHE_PROFILES[CATALOG_HTML_PROFILE_NAME]
  }
  if (isCatalogPath(pathname)) {
    return PUBLIC_CACHE_PROFILES[CATALOG_HTML_PROFILE_NAME]
  }
  if (MANGA_DETAIL_PATH.test(pathname)) {
    return PUBLIC_CACHE_PROFILES[CATALOG_HTML_PROFILE_NAME]
  }
  return undefined
}

/**
 * Stamps public cache headers on an anonymous catalog HTML response.
 *
 * @param response - Downstream response (any type is passed through)
 * @param request - Method, pathname, auth cookie flag and cookie header
 * @returns The response, with cache headers when every rule holds
 */
export const applyHtmlCache = <T>(
  response: T,
  { method, pathname, hasAuthCookie, cookieHeader }: HtmlCacheRequest
): T => {
  if (!(response instanceof Response)) return response
  if (method !== 'GET' || hasAuthCookie || response.status !== 200) {
    return response
  }
  if (response.headers.has('Cache-Control')) return response
  if (!response.headers.get('content-type')?.includes('text/html')) {
    return response
  }
  const profile = resolveHtmlCacheProfile(pathname)
  if (!profile) return response
  if (
    MANGA_DETAIL_PATH.test(pathname) &&
    hasCookie(cookieHeader, MANGA_VARY_COOKIE)
  ) {
    return response
  }
  return applyPublicCache(response, profile) as T
}
