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
 * already carry a `Cache-Control` are returned untouched (but see below).
 * Edge-cacheable HTML also gets `Cache-Tag: html` so deploys can purge it by
 * tag. A page whose request marked a failed load takes a short window instead
 * of its own; the shorter window wins when the route (a release) already cut
 * the page.
 */
import { applyPublicCache } from '@http/public-cache'
import { hasLoadFailure } from '@lib/observability/load-failure'
import { hasAuthCookie as hasAuthSessionCookie } from '@middleware/session-cookies'
import {
  MANGA_DETAIL_PATH,
  MANGA_VARY_COOKIE,
  PARTY_LOBBY_PATH,
} from './constants'
import { shortenForLoadFailure } from './degraded'
import { DEGRADED_HTML_CACHE_PROFILE } from './entity'
import {
  applyPrivateNoCache,
  applyUnshared,
  hasCookie,
  isSearchPath,
  isSharedView,
  withHtmlCacheTag,
} from './helpers'
import { resolveHtmlCacheProfile } from './profile'
import type { HtmlCacheRequest } from './types'

/**
 * Checks whether a request targets edge-cacheable catalog HTML.
 *
 * @param pathname - Request pathname
 * @param cookieHeader - Raw `Cookie` header, used to detect vary cookies
 * @param search - Query string; the party lobby with `?code=` is never cached
 * @returns `true` when the path has a cache profile and nothing rules it out
 */
export const isCacheableHtmlRequest = (
  pathname: string,
  cookieHeader?: string | null,
  search = '',
  edgeView: string | null = null
): boolean => {
  if (!resolveHtmlCacheProfile(pathname)) return false
  if (!isSharedView(cookieHeader, edgeView)) return false
  if (
    pathname === PARTY_LOBBY_PATH &&
    new URLSearchParams(search).has('code')
  ) {
    return false
  }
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
 * @param request - Method, pathname, query, auth cookie flag and cookie header
 * @returns The response, with cache headers when every rule holds
 */
export const applyHtmlCache = <T>(
  response: T,
  {
    method,
    pathname,
    search,
    hasAuthCookie,
    cookieHeader,
    edgeView = null,
  }: HtmlCacheRequest
): T => {
  if (!(response instanceof Response)) return response
  // Drawn for a view the URL does not name (or the other way round): no shared
  // cache may keep it, whatever the route asked for.
  if (
    !isSharedView(cookieHeader, edgeView) &&
    response.headers.get('content-type')?.includes('text/html')
  ) {
    return applyUnshared(response) as T
  }
  if (response.headers.has('Cache-Control')) {
    const shortened = shortenForLoadFailure(response, method)
    return (shortened ? withHtmlCacheTag(shortened) : response) as T
  }
  if (!response.headers.get('content-type')?.includes('text/html')) {
    return response
  }
  if (method === 'GET' && response.status === 200) {
    const profile = resolveHtmlCacheProfile(pathname)
    if (
      profile &&
      !(hasAuthCookie && isSearchPath(pathname)) &&
      isCacheableHtmlRequest(pathname, cookieHeader, search, edgeView)
    ) {
      const window = hasLoadFailure() ? DEGRADED_HTML_CACHE_PROFILE : profile
      return withHtmlCacheTag(applyPublicCache(response, window)) as T
    }
  }
  if (hasAuthCookie) {
    return applyPrivateNoCache(response) as T
  }
  return response
}
