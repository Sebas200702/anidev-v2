/**
 * Maps a request to its rate-limit bucket.
 *
 * @module middleware/rate-limit/resolve
 */
import { GENERAL_RATE_LIMIT, MEDIA_CACHE_HIT_RATE_LIMIT } from './constants'

import type { ResolvedRateLimit } from './resolve-types'
import { RULES } from './rules'
import { resolveStream } from './stream'

export type { ResolvedRateLimit }
export { STREAM_MANIFEST_RATE_LIMIT, STREAM_SEGMENT_RATE_LIMIT } from './stream'

/**
 * Picks the rate-limit bucket for a request.
 *
 * @param pathname - Request path
 * @param ip - Client IP
 * @param method - HTTP method; only `PUT` uploads and `POST` imports, stream failures, image searches, image feedback and crowd scene contributions get their own bucket
 * @remarks `/media` and `/og` (rendered cards) only get the loose in-process
 * request ceiling here (`store: 'memory'`); the strict miss budget is charged
 * in Redis by the route ({@link chargeMediaMiss}), where a cache hit can be
 * told apart from origin work.
 * @returns Keys, limit, and optional store override, or `null` for paths that are not limited
 */
export const resolveRateLimit = (
  pathname: string,
  ip: string,
  method = 'GET'
): ResolvedRateLimit | null => {
  if (pathname.startsWith('/api/health')) return null
  if (pathname.startsWith('/media/') || pathname.startsWith('/og/')) {
    return {
      keys: [`rl:media-hit:${ip}`],
      limit: MEDIA_CACHE_HIT_RATE_LIMIT,
      store: 'memory',
    }
  }
  if (!pathname.startsWith('/api/')) return null
  const rule = RULES.find((candidate) => candidate.matches(pathname, method))
  if (rule) return { keys: [`rl:${rule.bucket}:${ip}`], limit: rule.limit }
  if (pathname.startsWith('/api/stream')) return resolveStream(pathname, ip)
  return { keys: [`rl:gen:${ip}`], limit: GENERAL_RATE_LIMIT }
}
