/**
 * Fixed-window rate limiting over Dragonfly/Redis.
 *
 * @module middleware/rate-limit/service
 */
import { getClientIpFromHeaders } from '@http/client-ip'
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import { REQUEST_LIMIT_WINDOW_SECONDS } from './constants'

/** Resolves the visitor IP from a request; see {@link getClientIpFromHeaders}. */
export const getClientIp = (request: Request): string =>
  getClientIpFromHeaders(request.headers)

export interface RateLimitResult {
  allowed: boolean
  retryAfter: number
}

/** Atomic `INCR` + first-hit `EXPIRE`; returns `{ count, ttl }`. */
const INCREMENT_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
local ttl = redis.call('TTL', KEYS[1])
if count == 1 or ttl < 0 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return { count, ttl }
`

export const enforceRateLimit = async (
  keys: string[],
  limit: number,
  windowSeconds = REQUEST_LIMIT_WINDOW_SECONDS
): Promise<RateLimitResult> => {
  let isBlocked = false
  let maxRetryAfter = 0
  try {
    // Buckets are independent counters, so they are incremented concurrently.
    const counters = (await Promise.all(
      keys.map((key) => redis.eval(INCREMENT_SCRIPT, 1, key, windowSeconds))
    )) as Array<[number, number]>
    for (const [count, ttl] of counters) {
      if (count <= limit) continue
      isBlocked = true
      maxRetryAfter = Math.max(maxRetryAfter, ttl > 0 ? ttl : 1)
    }
  } catch (error) {
    logger.warn({ err: error }, 'Rate limiter degraded (fail-open)')
    return { allowed: true, retryAfter: 0 }
  }
  return { allowed: !isBlocked, retryAfter: maxRetryAfter }
}

export * from './resolve'
