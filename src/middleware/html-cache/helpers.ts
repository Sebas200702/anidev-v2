/**
 * Small checks and header rewrites of the HTML cache.
 *
 * @module middleware/html-cache/helpers
 */
import { readView } from '@utils/list-size'
import { shortenForLoadFailure } from './degraded'
import { HTML_CACHE_TAG, PRIVATE_HTML_CACHE_CONTROL } from './constants'

export const isSearchPath = (pathname: string) =>
  pathname === '/search' || pathname.startsWith('/search/')

export const hasCookie = (
  cookieHeader: string | null | undefined,
  name: string
) =>
  cookieHeader
    ?.split(';')
    .some((pair) => pair.split('=', 1)[0].trim() === name) ?? false

/** The URL the edge keys on must name exactly the view that gets drawn. */
export const isSharedView = (
  cookieHeader: string | null | undefined,
  edgeView: string | null
) => readView(cookieHeader).key === edgeView

export const applyPrivateNoCache = (response: Response): Response => {
  const headers = new Headers(response.headers)
  headers.set('Cache-Control', PRIVATE_HTML_CACHE_CONTROL)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export const applyUnshared = (response: Response): Response => {
  const headers = new Headers(response.headers)
  headers.set('Cache-Control', 'private, no-store')
  headers.delete('Cache-Tag')
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export const withHtmlCacheTag = (response: Response): Response => {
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

/** A page drawn for a view its URL does not name, or the other way round. */
export const isViewMismatch = (
  response: Response,
  cookieHeader: string | null | undefined,
  edgeView: string | null
) =>
  !isSharedView(cookieHeader, edgeView) &&
  Boolean(response.headers.get('content-type')?.includes('text/html'))

/** The route's own header wins, cut short when the page lost a section. */
export const keepRouteHeader = (
  response: Response,
  method: string
): Response => {
  const shortened = shortenForLoadFailure(response, method)
  return shortened ? withHtmlCacheTag(shortened) : response
}
