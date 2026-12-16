/**
 * 301 redirect from `/path/` to `/path`.
 *
 * @module middleware/trailing-slash/service
 * @remarks
 * Runs before session and rate-limit work so the redirect stays cheap.
 * Only `GET`/`HEAD` redirect; the root, excluded prefixes and paths whose last
 * segment has a file extension are left alone.
 */
import {
  TRAILING_SLASH_CACHE_CONTROL,
  TRAILING_SLASH_EXCLUDED_PREFIXES,
} from './constants'

/** Request fields the redirect decision needs. */
export interface TrailingSlashRequest {
  method: string
  pathname: string
  search: string
}

const FILE_EXTENSION = /\.[A-Za-z0-9]+$/

/**
 * Builds the 301 for a trailing-slash URL, or `null` when none applies.
 *
 * @param request - Method, pathname and query string (`?a=b` or empty).
 * @returns A `301` response with `Location` and `Cache-Control`, or `null`.
 */
export const resolveTrailingSlashRedirect = ({
  method,
  pathname,
  search,
}: TrailingSlashRequest): Response | null => {
  if (method !== 'GET' && method !== 'HEAD') return null
  if (pathname === '/' || !pathname.endsWith('/')) return null
  if (TRAILING_SLASH_EXCLUDED_PREFIXES.some((p) => pathname.startsWith(p))) {
    return null
  }
  const target = pathname.replace(/\/+$/, '')
  if (!target || FILE_EXTENSION.test(target)) return null

  return new Response(null, {
    status: 301,
    headers: {
      Location: `${target}${search}`,
      'Cache-Control': TRAILING_SLASH_CACHE_CONTROL,
    },
  })
}
