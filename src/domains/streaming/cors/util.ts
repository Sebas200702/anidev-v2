/**
 * CORS helpers for `/api/stream/*`.
 *
 * @module domains/streaming/cors/util
 * @remarks
 * The Cast receiver loads manifests, segments and keys from its own origin,
 * so every proxy response must be readable cross-origin. Any origin is
 * allowed because the signed, expiring URL is the capability and no
 * credentials are ever involved (`Allow-Credentials` is never sent).
 */
import {
  STREAM_CORS_ALLOWED_HEADERS,
  STREAM_CORS_EXPOSED_HEADERS,
  STREAM_CORS_MAX_AGE_SECONDS,
  STREAM_CORS_METHODS,
} from './constants'

/**
 * Copies `response` adding the read-side CORS headers.
 *
 * @param response - Any proxy response, success or error
 * @returns A new response with the same status, body and headers plus CORS
 */
export const withStreamCors = (response: Response): Response => {
  const headers = new Headers(response.headers)
  headers.set('Access-Control-Allow-Origin', '*')
  headers.set(
    'Access-Control-Expose-Headers',
    STREAM_CORS_EXPOSED_HEADERS.join(', ')
  )
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/** Answer to a CORS preflight (`OPTIONS`) for a proxy URL. */
export const createStreamPreflightResponse = (): Response =>
  new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': STREAM_CORS_METHODS,
      'Access-Control-Allow-Headers': STREAM_CORS_ALLOWED_HEADERS,
      'Access-Control-Max-Age': String(STREAM_CORS_MAX_AGE_SECONDS),
    },
  })
