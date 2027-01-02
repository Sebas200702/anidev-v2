/**
 * Ordered rate-limit rules for `/api/*` paths.
 *
 * @module middleware/rate-limit/rules
 */
import {
  ANONYMOUS_SIGN_IN_PATH,
  ANONYMOUS_SIGN_IN_RATE_LIMIT,
  AUTH_RATE_LIMIT,
  CSP_REPORT_ROUTE,
  CAST_REPORT_RATE_LIMIT,
  CAST_REPORT_ROUTE,
  CSP_REPORT_RATE_LIMIT,
  IMAGE_FEEDBACK_PATH,
  IMAGE_FEEDBACK_RATE_LIMIT,
  IMAGE_SEARCH_PATH,
  IMAGE_SEARCH_RATE_LIMIT,
  IMPORT_PATH,
  IMPORT_RATE_LIMIT,
  MANGA_IMAGE_PATH,
  MANGA_IMAGE_RATE_LIMIT,
  DEVICE_CODE_PATH,
  DEVICE_CODE_RATE_LIMIT,
  DEVICE_POLL_PATH,
  DEVICE_POLL_RATE_LIMIT,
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

export interface Rule {
  matches: (pathname: string, method: string) => boolean
  bucket: string
  limit: number
}

const prefix = (value: string) => (pathname: string) =>
  pathname.startsWith(value)

/** First match wins; order mirrors the historical if-chain. */
export const RULES: readonly Rule[] = [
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
    matches: prefix(DEVICE_POLL_PATH),
    bucket: 'device-poll',
    limit: DEVICE_POLL_RATE_LIMIT,
  },
  {
    matches: prefix(DEVICE_CODE_PATH),
    bucket: 'device',
    limit: DEVICE_CODE_RATE_LIMIT,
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
    matches: (p, m) => m === 'POST' && CAST_REPORT_ROUTE.test(p),
    bucket: 'cast-report',
    limit: CAST_REPORT_RATE_LIMIT,
  },
  {
    matches: (p, m) => m === 'POST' && STREAM_FAILURE_PATH.test(p),
    bucket: 'stream-fail',
    limit: STREAM_FAILURE_RATE_LIMIT,
  },
  {
    matches: (p, m) => m === 'POST' && IMAGE_SEARCH_PATH.test(p),
    bucket: 'image-search',
    limit: IMAGE_SEARCH_RATE_LIMIT,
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
