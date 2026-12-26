/**
 * Edge caching of catalog HTML and private no-cache for authenticated non-catalog HTML.
 *
 * @module middleware/html-cache/service
 * @remarks
 * Catalog HTML is 100% user-independent — shared across anonymous and signed-in
 * visitors while user UI hydrates on the client. Cloudflare defers to the origin
 * `Cache-Control`, so this header is the single switch. Manga detail pages are
 * skipped when the language cookie is sent, and `/search` pages are skipped for
 * signed-in requests so SSR can load personalized search landing/history.
 * Non-catalog authenticated HTML responses without an explicit `Cache-Control`
 * are stamped with `private, no-cache`. Non-HTML responses and responses that
 * already carry a `Cache-Control` are returned untouched. Edge-cacheable HTML
 * also gets `Cache-Tag: html` so deploys can purge it by tag.
 */
import { applyPublicCache, type PublicCacheProfile } from '@http/public-cache'
import { hasAuthCookie as hasAuthSessionCookie } from '@middleware/session-cookies'
import {
  ANIME_LANDING_CACHE_PROFILE,
  ANIME_LANDING_PATH,
  CALENDAR_PATHS,
  CATALOG_HTML_CACHE_PROFILE,
  CATALOG_HTML_ROOTS,
  HTML_CACHE_TAG,
  HOME_HTML_CACHE_PROFILE,
  HOME_PATH,
  MANGA_DETAIL_PATH,
  MANGA_VARY_COOKIE,
  PRIVATE_HTML_CACHE_CONTROL,
  STATIC_PAGE_PATHS,
} from './constants'
import type { HtmlCacheRequest } from './types'

const isCatalogPath = (pathname: string) =>
  CATALOG_HTML_ROOTS.some(
    (root) => pathname === root || pathname.startsWith(`${root}/`)
  )

const isSearchPath = (pathname: string) =>
  pathname === '/search' || pathname.startsWith('/search/')

const hasCookie = (cookieHeader: string | null | undefined, name: string) =>
  cookieHeader
    ?.split(';')
    .some((pair) => pair.split('=', 1)[0].trim() === name) ?? false

const applyPrivateNoCache = (response: Response): Response => {
  const headers = new Headers(response.headers)
  headers.set('Cache-Control', PRIVATE_HTML_CACHE_CONTROL)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

const withHtmlCacheTag = (response: Response): Response => {
  const existing = response.headers.get('Cache-Tag')
  const tags = existing?.split(',').map((tag) => tag.trim()) ?? []
  if (tags.includes(HTML_CACHE_TAG)) return response
  const headers = new Headers(response.headers)
  headers.set(
    'Cache-Tag',
    existing ? `${existing},${HTML_CACHE_TAG}` : HTML_CACHE_TAG
  )
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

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
  if (pathname === ANIME_LANDING_PATH) return ANIME_LANDING_CACHE_PROFILE
  if ((CALENDAR_PATHS as readonly string[]).includes(pathname)) {
    return ANIME_LANDING_CACHE_PROFILE
  }
  if ((STATIC_PAGE_PATHS as readonly string[]).includes(pathname)) {
    return CATALOG_HTML_CACHE_PROFILE
  }
  if (isCatalogPath(pathname)) return CATALOG_HTML_CACHE_PROFILE
  if (MANGA_DETAIL_PATH.test(pathname)) {
    return CATALOG_HTML_CACHE_PROFILE
  }
  return undefined
}

/**
 * Checks whether a request targets edge-cacheable catalog HTML.
 *
 * @param pathname - Request pathname
 * @param cookieHeader - Raw `Cookie` header, used to detect vary cookies
 * @returns `true` when the path has a cache profile and no vary cookie applies
 */
export const isCacheableHtmlRequest = (
  pathname: string,
  cookieHeader?: string | null
): boolean => {
  if (!resolveHtmlCacheProfile(pathname)) return false
  if (isSearchPath(pathname) && hasAuthSessionCookie(cookieHeader ?? null)) {
    return false
  }
  if (
    MANGA_DETAIL_PATH.test(pathname) &&
    hasCookie(cookieHeader, MANGA_VARY_COOKIE)
  ) {
    return false
  }
  return true
}

/**
 * Stamps public cache headers on catalog HTML responses (shared across
 * anonymous and signed-in visitors, except `/search` which is public-cached
 * only for anonymous visitors), or `private, no-cache` on authenticated
 * non-catalog HTML responses.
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
  if (response.headers.has('Cache-Control')) return response
  if (!response.headers.get('content-type')?.includes('text/html')) {
    return response
  }
  if (method === 'GET' && response.status === 200) {
    const profile = resolveHtmlCacheProfile(pathname)
    if (
      profile &&
      !(hasAuthCookie && isSearchPath(pathname)) &&
      isCacheableHtmlRequest(pathname, cookieHeader)
    ) {
      return withHtmlCacheTag(applyPublicCache(response, profile)) as T
    }
  }
  if (hasAuthCookie) {
    return applyPrivateNoCache(response) as T
  }
  return response
}
