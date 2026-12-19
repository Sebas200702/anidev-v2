/**
 * Fixed-window rate limiting over Dragonfly/Redis.
 *
 * @module middleware/rate-limit/service
 */
import { getClientIpFromHeaders } from '@http/client-ip'
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import {
  ANONYMOUS_SIGN_IN_PATH,
  ANONYMOUS_SIGN_IN_RATE_LIMIT,
  AUTH_RATE_LIMIT,
  CSP_REPORT_ROUTE,
  CSP_REPORT_RATE_LIMIT,
  GENERAL_RATE_LIMIT,
  IMPORT_PATH,
  IMPORT_RATE_LIMIT,
  MEDIA_CACHE_HIT_RATE_LIMIT,
  REQUEST_LIMIT_WINDOW_SECONDS,
  MANGA_IMAGE_PATH,
  MANGA_IMAGE_RATE_LIMIT,
  MANGA_PAGE_THUMB_PATH,
  MANGA_THUMB_RATE_LIMIT,
  PARTY_PATH,
  PARTY_RATE_LIMIT,
  PASSWORD_STRENGTH_PATH,
  PASSWORD_STRENGTH_RATE_LIMIT,
  STREAM_FAILURE_PATH,
  STREAM_FAILURE_RATE_LIMIT,
  UPLOAD_PATH,
  UPLOAD_RATE_LIMIT,
  VERIFY_EMAIL_PATH,
  VERIFY_EMAIL_RATE_LIMIT,
} from './constants'

/**
 * Streaming budgets (owner decision #3): split buckets so hls.js's hundreds
 * of segment fetches per playback never exhaust the manifest budget.
 */
export const STREAM_MANIFEST_RATE_LIMIT = 60
export const STREAM_SEGMENT_RATE_LIMIT = 600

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
  limit: number
): Promise<RateLimitResult> => {
  let isBlocked = false
  let maxRetryAfter = 0
  try {
    // Buckets are independent counters, so they are incremented concurrently.
    const counters = (await Promise.all(
      keys.map((key) =>
        redis.eval(INCREMENT_SCRIPT, 1, key, REQUEST_LIMIT_WINDOW_SECONDS)
      )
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

export interface ResolvedRateLimit {
  keys: string[]
  limit: number
  store?: 'memory'
}

/**
 * Picks the rate-limit bucket for a request.
 *
 * @param pathname - Request path
 * @param ip - Client IP
 * @param method - HTTP method; only `PUT` uploads and `POST` imports get their own bucket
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
  const isMediaLike =
    pathname.startsWith('/media/') || pathname.startsWith('/og/')
  if (!(pathname.startsWith('/api/') || isMediaLike)) {
    return null
  }
  if (isMediaLike) {
    return {
      keys: [`rl:media-hit:${ip}`],
      limit: MEDIA_CACHE_HIT_RATE_LIMIT,
      store: 'memory',
    }
  }
  if (
    pathname.startsWith('/api/auth/login') ||
    pathname.startsWith('/api/auth/register')
  ) {
    return { keys: [`rl:auth:ip:${ip}`], limit: AUTH_RATE_LIMIT }
  }
  if (pathname.startsWith(ANONYMOUS_SIGN_IN_PATH)) {
    return {
      keys: [`rl:anon:${ip}`],
      limit: ANONYMOUS_SIGN_IN_RATE_LIMIT,
    }
  }
  if (pathname.startsWith(PASSWORD_STRENGTH_PATH)) {
    return {
      keys: [`rl:password:${ip}`],
      limit: PASSWORD_STRENGTH_RATE_LIMIT,
    }
  }
  if (pathname.startsWith(VERIFY_EMAIL_PATH)) {
    return { keys: [`rl:verify-email:${ip}`], limit: VERIFY_EMAIL_RATE_LIMIT }
  }
  if (method === 'PUT' && UPLOAD_PATH.test(pathname)) {
    return { keys: [`rl:upload:${ip}`], limit: UPLOAD_RATE_LIMIT }
  }
  if (method === 'POST' && IMPORT_PATH.test(pathname)) {
    return { keys: [`rl:import:${ip}`], limit: IMPORT_RATE_LIMIT }
  }
  if (method === 'POST' && CSP_REPORT_ROUTE.test(pathname)) {
    return { keys: [`rl:csp-report:${ip}`], limit: CSP_REPORT_RATE_LIMIT }
  }
  if (method === 'POST' && STREAM_FAILURE_PATH.test(pathname)) {
    return {
      keys: [`rl:stream-fail:${ip}`],
      limit: STREAM_FAILURE_RATE_LIMIT,
    }
  }
  if (MANGA_PAGE_THUMB_PATH.test(pathname)) {
    return {
      keys: [`rl:manga-thumb:${ip}`],
      limit: MANGA_THUMB_RATE_LIMIT,
    }
  }
  if (pathname.startsWith(MANGA_IMAGE_PATH)) {
    return {
      keys: [`rl:manga-img:${ip}`],
      limit: MANGA_IMAGE_RATE_LIMIT,
    }
  }
  if (pathname === PARTY_PATH || pathname.startsWith(`${PARTY_PATH}/`)) {
    return { keys: [`rl:party:${ip}`], limit: PARTY_RATE_LIMIT }
  }
  if (pathname.startsWith('/api/stream')) {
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
  return { keys: [`rl:gen:${ip}`], limit: GENERAL_RATE_LIMIT }
}
