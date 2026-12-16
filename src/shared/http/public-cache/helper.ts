/**
 * Edge-cache headers for public, user-independent JSON API responses.
 *
 * @module shared/http/public-cache/helper
 * @remarks
 * A Cloudflare rule only makes these paths cacheable for requests without a
 * session cookie and defers to the origin `Cache-Control`, so this header is
 * the single switch. Use it only on `GET` routes whose body never depends on
 * `locals.user`, cookies or request headers.
 *
 * @see {@link PUBLIC_CACHE_PROFILES}
 */
import type { APIRoute } from 'astro'
import { NO_STORE_CACHE_CONTROL, PUBLIC_CACHE_PROFILES } from './constants'
import type { PublicCacheProfile, PublicCacheProfileName } from './types'

const toCacheControl = ({ browser, edge, swr }: PublicCacheProfile) =>
  `public, max-age=${browser}, s-maxage=${edge}, stale-while-revalidate=${swr}`

const pickCacheControl = (
  response: Response,
  profile: PublicCacheProfile
): string | null => {
  if (response.headers.has('Set-Cookie')) return NO_STORE_CACHE_CONTROL
  if (response.headers.get('x-stale') === 'true') return NO_STORE_CACHE_CONTROL
  if (response.status === 200) return toCacheControl(profile)
  // A non-200 keeps whatever the route already decided.
  return response.headers.has('Cache-Control') ? null : NO_STORE_CACHE_CONTROL
}

/**
 * Stamps `Cache-Control` on a response.
 *
 * @param response - Response produced by the route
 * @param profile - Windows applied to a fresh `200`
 * @returns A new `Response` (same body, status and headers) with the header set
 *
 * @remarks
 * Fresh `200` → `public, max-age, s-maxage, stale-while-revalidate`. A stale
 * serve (`x-stale: true`) or a response that sets a cookie → `no-store`. Any
 * other status keeps an existing `Cache-Control`, else gets `no-store`.
 */
export const applyPublicCache = (
  response: Response,
  profile: PublicCacheProfile
): Response => {
  const cacheControl = pickCacheControl(response, profile)
  const headers = new Headers(response.headers)
  if (cacheControl) headers.set('Cache-Control', cacheControl)

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/**
 * Wraps an `APIRoute` so its response carries the profile's cache headers.
 *
 * @param profileName - Key of {@link PUBLIC_CACHE_PROFILES}
 * @returns Route decorator, composable outside `withZodValidation`
 *
 * @example
 * ```typescript
 * export const GET: APIRoute = withPublicCache('SHORT')(
 *   withZodValidation(schema)(withErrorHandling(handler))
 * )
 * ```
 */
export const withPublicCache =
  (profileName: PublicCacheProfileName) =>
  (route: APIRoute): APIRoute =>
  async (context) =>
    applyPublicCache(await route(context), PUBLIC_CACHE_PROFILES[profileName])
