/**
 * Cuts a route's own public window short when a section failed to load.
 *
 * @module middleware/html-cache/degraded
 */
import { applyPublicCache } from '@http/public-cache'
import { hasLoadFailure } from '@lib/observability/load-failure'
import { DEGRADED_HTML_CACHE_PROFILE } from './entity'

const UNSHARED = ['private', 'no-store', 'no-cache']

const outlivesDegraded = (cacheControl: string): boolean => {
  const directives = cacheControl
    .toLowerCase()
    .split(',')
    .map((directive) => directive.trim())
  if (!directives.includes('public')) return false
  if (directives.some((d) => UNSHARED.includes(d.split('=')[0]))) return false
  const edge = directives.find((d) => d.startsWith('s-maxage='))
  return Number(edge?.split('=')[1]) > DEGRADED_HTML_CACHE_PROFILE.edge
}

/**
 * @param response - Response that already carries a `Cache-Control`
 * @param method - Request method
 * @returns The response with the degraded window, or `null` when its own
 * header stands: not a failed `GET` `200` page, not public, or already shorter
 */
export const shortenForLoadFailure = (
  response: Response,
  method: string
): Response | null => {
  const applies =
    method === 'GET' &&
    response.status === 200 &&
    response.headers.get('content-type')?.includes('text/html') &&
    hasLoadFailure() &&
    outlivesDegraded(response.headers.get('Cache-Control') ?? '')
  return applies
    ? applyPublicCache(response, DEGRADED_HTML_CACHE_PROFILE)
    : null
}
