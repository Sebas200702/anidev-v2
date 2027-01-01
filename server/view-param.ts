/**
 * Moves the `?_view=` the edge added into a header, so no page, redirect or
 * link ever sees it. A header sent by a client is dropped first.
 *
 * @module server/view-param
 */
const PARAM = '_view='
const HEADER = 'x-anidev-view'

export const moveViewParam = (request: Request): Request => {
  const url = new URL(request.url)
  const pairs = url.search.slice(1).split('&')
  const view = pairs.find((pair) => pair.startsWith(PARAM))
  if (!view && !request.headers.has(HEADER)) return request
  const headers = new Headers(request.headers)
  headers.delete(HEADER)
  if (view) {
    headers.set(HEADER, view.slice(PARAM.length))
    // An empty query gives `?&_view=`, so empty pairs go too.
    url.search = pairs
      .filter((pair) => pair && !pair.startsWith(PARAM))
      .join('&')
  }
  return new Request(url, {
    method: request.method,
    headers,
    body: request.body,
    signal: request.signal,
  })
}
