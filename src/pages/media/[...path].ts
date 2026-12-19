/**
 * Media image proxy and optimization endpoint.
 *
 * @module pages/media/[...path]
 *
 * **Route:** `GET /media/*`
 *
 * **Authentication:** Public — no session required ({@link isPublicRoute} allowlists `/media`).
 *
 * Resolves semantic media paths (entity type, ID, size), fetches the upstream asset,
 * optionally resizes/recompresses it, and returns raw image bytes. Validation failures
 * and service errors are returned as JSON envelopes consistent with other API routes.
 * Cache misses, streamed media and `400`s spend the strict miss budget
 * ({@link chargeMediaMiss}); cache hits only count toward the middleware ceiling.
 *
 * @see {@link mediaRequestSchema} — request validation schema
 * @see {@link mediaService.optimizeMedia} — fetch and optimization pipeline
 * @see {@link mapErrorToHttp} — error-to-HTTP mapping
 */

import { DomainError, RateLimitedError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { withZodValidation } from '@http/with-validation'
import { createErrorResponse } from '@shared/http/create-api-response-util'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { UpstreamThrottledError } from '@media/errors'
import { mediaRequestSchema } from '@media/schemas/media-schema'
import { mediaService } from '@media/services/media'
import {
  DEGRADED_CACHE_CONTROL,
  OPTIMIZED_IMAGE_CACHE_CONTROL,
  PLACEHOLDER_CACHE_CONTROL,
} from '@media/constants'
import { isStreamedMedia } from '@media/utils/image/media-path-guards'
import { isStreamStart } from '@media/services/media-fetch/range'
import {
  toRawMediaHeadResponse,
  toRawMediaResponse,
} from '@media/mappers/raw-media-response'
import {
  chargeMediaMiss,
  createRateLimitedResponse,
  getClientIp,
  withMediaMissBudget,
} from '@middleware/rate-limit'
import type { APIRoute } from 'astro'

/** Streams a raw (video/audio) asset; a ranged stream pays once, on its first chunk. */
const serveStreamedMedia = async (
  request: Request,
  parsed: NonNullable<ReturnType<typeof mediaService.parsePath>>,
  query: { version?: string; resolution?: string },
  chargeMiss: () => Promise<unknown>
): Promise<Response> => {
  const isHead = request.method === 'HEAD'
  const range = isHead
    ? 'bytes=0-0'
    : (request.headers.get('range') ?? undefined)
  // The follow-up chunks of the same playback must not drain the strict budget.
  if (isStreamStart(range)) await chargeMiss()
  const rawMedia = await mediaService.fetchRawMedia(parsed, {
    version: query.version,
    resolution: query.resolution,
    range,
    signal: request.signal,
  })

  return isHead
    ? toRawMediaHeadResponse(rawMedia)
    : toRawMediaResponse(rawMedia)
}

/** Cache-Control of an optimized image: degraded beats placeholder beats normal. */
const cacheControlFor = ({
  isDegraded,
  isPlaceholder,
}: {
  isDegraded?: boolean
  isPlaceholder?: boolean
}): string => {
  if (isDegraded) return DEGRADED_CACHE_CONTROL
  if (isPlaceholder) return PLACEHOLDER_CACHE_CONTROL
  return OPTIMIZED_IMAGE_CACHE_CONTROL
}

/**
 * Proxies and optimizes an entity media image for the given semantic path.
 *
 * @remarks
 * **Request**
 *
 * | Source | Field | Type | Required | Description |
 * |--------|-------|------|----------|-------------|
 * | Params | `path` | `string` | Yes | Catch-all route segments (e.g. `anime/123/poster/large`) |
 * | Query | `w` | `number` | No | Output width in pixels (positive integer) |
 * | Query | `q` | `number` | No | Output quality 1–100 |
 * | Query | `source` | `'myanimelist' \| 'anilist' \| 'kitsu' \| 'thetvdb' \| 'tmdb' \| 'custom' \| 'youtube'` | No | Upstream source filter |
 *
 * **Success response — `200 OK`**
 *
 * Returns optimized image bytes (not JSON). Headers include `Content-Type` set to the
 * output MIME type (e.g. `image/webp`, `image/jpeg`).
 *
 * **Error responses** (JSON envelope: `{ data: null, status, error, meta }`)
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | Params or query fail {@link mediaRequestSchema} validation |
 * | 400 | `INVALID_IMAGE_PATH` | Semantic path cannot be parsed or is invalid |
 * | 400 | `VALIDATION_ERROR` | Malformed `Range` header on a streamed asset |
 * | 416 | `RANGE_NOT_SATISFIABLE` | Upstream rejected the requested byte range |
 * | 429 | `RATE_LIMITED` | Miss budget (`rl:media:<ip>`) exhausted; has `Retry-After` |
 * | 500 | `EXTERNAL_API_ERROR` | Upstream media fetch failed |
 * | 500 | `DB_ERROR` | Database lookup for media metadata failed |
 * | 500 | `CACHE_ERROR` | Cache read/write failure |
 * | 500 | `UNKNOWN_ERROR` | Unhandled throwable |
 *
 * @example
 * ```bash
 * curl -o poster.webp "http://localhost:4321/media/anime/5114/poster/large?w=400&q=85"
 * ```
 *
 * @example
 * ```typescript
 * const res = await fetch('/media/anime/5114/poster/large?w=400&q=85')
 * if (res.ok) {
 *   const blob = await res.blob()
 *   // use blob as image source
 * } else {
 *   const err = await res.json()
 *   // { data: null, status: 400, error: 'Invalid request', meta: { details: { issues: [...] } } }
 * }
 * ```
 */
export const GET: APIRoute = withMediaMissBudget(
  withZodValidation(mediaRequestSchema)(async ({ request, validated }) => {
    const chargeMiss = () => chargeMediaMiss(getClientIp(request))
    try {
      const parsed = mediaService.parsePath(validated.params.path)

      if (!parsed) {
        throw new DomainError(
          ErrorCodes.INVALID_IMAGE_PATH,
          'Invalid media path',
          { path: validated.params.path }
        )
      }

      if (isStreamedMedia(parsed.entityType, parsed.mediaType)) {
        return await serveStreamedMedia(
          request,
          parsed,
          validated.query,
          chargeMiss
        )
      }

      const { w: width, q: quality, source, on: surface } = validated.query
      const optimizedImage = await mediaService.optimizeMedia(
        parsed,
        { width, quality, source, surface },
        { onCacheMiss: chargeMiss }
      )

      const body = new Uint8Array(
        optimizedImage.buffer.buffer as ArrayBuffer,
        optimizedImage.buffer.byteOffset,
        optimizedImage.buffer.byteLength
      )

      return new Response(body, {
        headers: {
          'Content-Type': optimizedImage.mimeType,
          'Cache-Control': cacheControlFor(optimizedImage),
          'X-Content-Type-Options': 'nosniff',
        },
      })
    } catch (error) {
      if (error instanceof RateLimitedError) {
        return createRateLimitedResponse(error.retryAfterSeconds)
      }
      const { payload, headers } = createErrorResponse(error)
      // A throttled upstream recovers in seconds: retry sooner than the
      // generic 30 s infra hint.
      const retryHeaders =
        error instanceof UpstreamThrottledError
          ? { ...headers, 'Retry-After': String(error.retryAfterSeconds) }
          : headers
      return jsonResponse(payload, retryHeaders, payload.status)
    }
  })
)
