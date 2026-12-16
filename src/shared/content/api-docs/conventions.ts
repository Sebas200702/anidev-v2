/**
 * Conventions that apply to every endpoint: envelope, errors, limits, caching.
 *
 * @module shared/content/api-docs/conventions
 * @remarks
 * Written once here and rendered by the docs intro. Numbers mirror
 * `@middleware/rate-limit/constants` and `@http/public-cache`; keep them in
 * sync when those change.
 */
import { API_BASE_URL } from '../constants'

/** Public base URL every path in the docs is relative to. */
export const DOCS_BASE_URL = API_BASE_URL

/** Shape of every response, with a worked example. */
export const ENVELOPE_EXAMPLE = {
  data: { status: 'ok' },
  status: 200,
  meta: {},
}

/** Envelope fields. */
export const ENVELOPE_FIELDS: readonly (readonly [string, string])[] = [
  ['data', 'The payload, or null when the request failed.'],
  ['status', 'The HTTP status, repeated in the body.'],
  ['error', 'Human-readable message (failures only).'],
  ['code', 'Stable error code you can branch on (failures only).'],
  ['meta', 'Pagination (page, total, hasNext) or extra details.'],
]

/** Error codes a client should expect. */
export const ERROR_CODES: readonly (readonly [string, string, string])[] = [
  ['400', 'VALIDATION_ERROR', 'A parameter is missing or invalid.'],
  [
    '404',
    'ANIME_NOT_FOUND',
    'No such resource; each kind has its own *_NOT_FOUND code.',
  ],
  ['429', 'RATE_LIMITED', 'Too many requests; wait for Retry-After seconds.'],
  ['500', 'DB_ERROR', 'The database failed. Retry later.'],
  ['503', 'EXTERNAL_API_ERROR', 'An upstream service failed or timed out.'],
]

/** Per-IP, one-minute windows. */
export const RATE_LIMITS: readonly (readonly [string, string])[] = [
  ['General API', '60 requests'],
  ['Manga page images', '600 requests'],
  ['Optimized images (/media)', '300 cache misses; hits are capped at 3000'],
]

/** Edge cache profiles and what they mean for a client. */
export const CACHE_PROFILES: readonly (readonly [string, string])[] = [
  ['SHORT', 'Lists and search: browsers keep them 1 minute, the CDN up to 5.'],
  [
    'LONG',
    'Per-id details: browsers keep them 5 minutes, the CDN up to 1 hour.',
  ],
  ['none', 'Never cached.'],
]
