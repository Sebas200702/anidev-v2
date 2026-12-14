/**
 * Adds the `Server-Timing` header to responses.
 *
 * @module middleware/request-timing/service
 * @remarks
 * `db`/`cache` are the SUM of operation durations, so they can exceed wall time
 * with parallel queries or pipelines. `app` runs from middleware entry until the
 * `Response` is returned: DB/cache calls made by components streamed afterwards
 * are not captured. The header is skipped for `/api/auth/` and `/api/user/`
 * (counts could leak whether an email exists) and for responses whose
 * `Cache-Control` is `public` (an edge cache would replay the MISS timings on
 * every HIT), so call it after the cache headers are final.
 */
import {
  SERVER_TIMING_EXCLUDED_PREFIXES,
  SERVER_TIMING_HEADER,
  appendServerTiming,
  formatServerTiming,
  getRequestTiming,
} from '@lib/observability/request-timing'

/**
 * Sets (or appends to) `Server-Timing` on `response`.
 *
 * @param response - Value returned by `next()`; non-`Response` values pass through.
 * @param pathname - Request path, used for the exclusion list.
 */
export const applyServerTiming = <T>(response: T, pathname: string): T => {
  const timing = getRequestTiming()
  if (!(response instanceof Response) || !timing) return response
  if (SERVER_TIMING_EXCLUDED_PREFIXES.some((p) => pathname.startsWith(p))) {
    return response
  }
  if (response.headers.get('Cache-Control')?.includes('public')) return response
  const value = formatServerTiming(timing, performance.now() - timing.startedAt)
  try {
    response.headers.set(
      SERVER_TIMING_HEADER,
      appendServerTiming(response.headers.get(SERVER_TIMING_HEADER), value)
    )
  } catch {
    // Immutable headers (redirects, fetch passthrough): skip the diagnostic header.
  }
  return response
}
