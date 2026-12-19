/**
 * Streaming rate-limit buckets.
 *
 * @module middleware/rate-limit/stream
 */
import type { ResolvedRateLimit } from './resolve-types'

/**
 * Streaming budgets (owner decision #3): split buckets so hls.js's hundreds
 * of segment fetches per playback never exhaust the manifest budget.
 */
export const STREAM_MANIFEST_RATE_LIMIT = 60
export const STREAM_SEGMENT_RATE_LIMIT = 600

export const resolveStream = (
  pathname: string,
  ip: string
): ResolvedRateLimit => {
  const depth = pathname.split('/').filter(Boolean).length
  return depth <= 5
    ? {
        keys: [`rl:stream-manifest:${ip}`],
        limit: STREAM_MANIFEST_RATE_LIMIT,
      }
    : {
        keys: [`rl:stream-segment:${ip}`],
        limit: STREAM_SEGMENT_RATE_LIMIT,
      }
}
