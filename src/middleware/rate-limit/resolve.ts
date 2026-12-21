/**
 * Maps a request to its rate-limit bucket.
 *
 * @module middleware/rate-limit/resolve
 */
import {
  ANONYMOUS_SIGN_IN_PATH,
  ANONYMOUS_SIGN_IN_RATE_LIMIT,
  AUTH_RATE_LIMIT,
  CSP_REPORT_ROUTE,
  CSP_REPORT_RATE_LIMIT,
  GENERAL_RATE_LIMIT,
  IMAGE_FEEDBACK_PATH,
  IMAGE_FEEDBACK_RATE_LIMIT,
  IMPORT_PATH,
  IMPORT_RATE_LIMIT,
  MEDIA_CACHE_HIT_RATE_LIMIT,
  MANGA_IMAGE_PATH,
  MANGA_IMAGE_RATE_LIMIT,
  MANGA_PAGE_THUMB_PATH,
  MANGA_THUMB_RATE_LIMIT,
  PARTY_PATH,
  PARTY_RATE_LIMIT,
  PASSWORD_STRENGTH_PATH,
  PASSWORD_STRENGTH_RATE_LIMIT,
  SCENE_BATCH_PATH,
  SCENE_BATCH_RATE_LIMIT,
  SCENE_SESSION_PATH,
  SCENE_SESSION_RATE_LIMIT,
  STREAM_FAILURE_PATH,
  STREAM_FAILURE_RATE_LIMIT,
  UPLOAD_PATH,
  UPLOAD_RATE_LIMIT,
  VERIFY_EMAIL_PATH,
  VERIFY_EMAIL_RATE_LIMIT,
} from './constants'
import type { ResolvedRateLimit } from './resolve-types'
import { resolveStream } from './stream'

export type { ResolvedRateLimit }
export { STREAM_MANIFEST_RATE_LIMIT, STREAM_SEGMENT_RATE_LIMIT } from './stream'

interface Rule {
  matches: (pathname: string, method: string) => boolean
  bucket: string
  limit: number
}

const prefix = (value: string) => (pathname: string) =>
  pathname.startsWith(value)

/** First match wins; order mirrors the historical if-chain. */
const RULES: readonly Rule[] = [
  {
    matches: (p) =>
      p.startsWith('/api/auth/login') || p.startsWith('/api/auth/register'),
    bucket: 'auth:ip',
    limit: AUTH_RATE_LIMIT,
  },
  {
    matches: prefix(ANONYMOUS_SIGN_IN_PATH),
    bucket: 'anon',
    limit: ANONYMOUS_SIGN_IN_RATE_LIMIT,
  },
  {
    matches: prefix(PASSWORD_STRENGTH_PATH),
    bucket: 'password',
    limit: PASSWORD_STRENGTH_RATE_LIMIT,
  },
  {
    matches: prefix(VERIFY_EMAIL_PATH),
    bucket: 'verify-email',
    limit: VERIFY_EMAIL_RATE_LIMIT,
  },
  {
    matches: (p, m) => m === 'PUT' && UPLOAD_PATH.test(p),
    bucket: 'upload',
    limit: UPLOAD_RATE_LIMIT,
  },
  {
    matches: (p, m) => m === 'POST' && IMPORT_PATH.test(p),
    bucket: 'import',
    limit: IMPORT_RATE_LIMIT,
  },
  {
    matches: (p, m) => m === 'POST' && CSP_REPORT_ROUTE.test(p),
    bucket: 'csp-report',
    limit: CSP_REPORT_RATE_LIMIT,
  },
  {
    matches: (p, m) => m === 'POST' && STREAM_FAILURE_PATH.test(p),
    bucket: 'stream-fail',
    limit: STREAM_FAILURE_RATE_LIMIT,
  },
  {
    matches: (p, m) => m === 'POST' && IMAGE_FEEDBACK_PATH.test(p),
    bucket: 'image-feedback',
    limit: IMAGE_FEEDBACK_RATE_LIMIT,
  },
  {
    matches: (p, m) => m === 'POST' && SCENE_SESSION_PATH.test(p),
    bucket: 'scene-session',
    limit: SCENE_SESSION_RATE_LIMIT,
  },
  {
    matches: (p, m) => m === 'POST' && SCENE_BATCH_PATH.test(p),
    bucket: 'scene-batch',
    limit: SCENE_BATCH_RATE_LIMIT,
  },
  {
    matches: (p) => MANGA_PAGE_THUMB_PATH.test(p),
    bucket: 'manga-thumb',
    limit: MANGA_THUMB_RATE_LIMIT,
  },
  {
    matches: prefix(MANGA_IMAGE_PATH),
    bucket: 'manga-img',
    limit: MANGA_IMAGE_RATE_LIMIT,
  },
  {
    matches: (p) => p === PARTY_PATH || p.startsWith(`${PARTY_PATH}/`),
    bucket: 'party',
    limit: PARTY_RATE_LIMIT,
  },
]

/**
 * Picks the rate-limit bucket for a request.
 *
 * @param pathname - Request path
 * @param ip - Client IP
 * @param method - HTTP method; only `PUT` uploads and `POST` imports, stream failures, image feedback and crowd scene contributions get their own bucket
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
