/**
 * Signed HLS playback proxy endpoint.
 *
 * @module pages/api/stream/[...path]
 *
 * **Route:** `GET /api/stream/{sourceId}/{expiry}/{hmac}` — the manifest
 * request minted by the episode API — plus the rewritten sub-request shape
 * `GET /api/stream/{sourceId}/{expiry}/{hmac}/{kind}/{sealedBlob}` the
 * rewritten playlists emit (`kind`: `pl` playlist, `seg` segment/key, `vtt`
 * subtitle track), or `GET /api/stream/{sourceId}/{expiry}/{hmac}/full` — the
 * cacheable whole-object variant of an mp4 (always `200` from a full upstream
 * `200`, public only then; the client `Range` is not forwarded).
 *
 * **Authentication:** Public route with a signed URL. The HMAC over
 * `sourceId|expiry` (`STREAM_SIGNING_SECRET`, optional all-or-none) authorizes
 * the cached-source lookup; the per-host allow-list is the SSRF boundary.
 * When the secret is unset the deployment serves `404 STREAM_NOT_CONFIGURED`
 * instead of crashing.
 *
 * The service resolves the row's SEALED token to the upstream URL, fetches it
 * through the keeply proxy (s1 → s2 serve-time fallback) or directly for
 * subtitles, rewrites every playlist URI into signed proxy URLs inheriting
 * this request's expiry/signature, streams segments/keys with Range
 * passthrough, and normalizes the disguised `.jpeg` subtitles to `text/vtt`.
 * Headers and resolved upstream URLs stay server-side.
 *
 * @see {@link module:domains/streaming/services/streaming} — orchestration
 * @see {@link module:domains/streaming/schemas/stream-request} — request schema
 * @see {@link mapErrorToHttp} — error-to-HTTP mapping
 */
import { withZodValidation } from '@http/with-validation'
import { createErrorResponse } from '@shared/http/create-api-response-util'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { logger } from '@utils/logger-util'
import { STREAM_NO_STORE_CACHE_CONTROL } from '@streaming/constants'
import { createStreamPreflightResponse, withStreamCors } from '@streaming/cors'
import { recordSourceFailure } from '@streaming/services/source-health'
import { streamRequestSchema } from '@streaming/schemas/stream-request'
import { streamingService } from '@streaming/services/streaming'
import type { APIRoute } from 'astro'

const MANIFEST_SEGMENTS = 3

/**
 * Remembers, for every user, a manifest the upstream refused even after the
 * service's refresh-and-retry. Fire-and-forget and fail-open.
 */
const markManifestFailure = (error: unknown, path: string): void => {
  const segments = path.split('/')
  const isUpstreamFailure =
    error instanceof InfraError &&
    error.code === ErrorCodes.STREAM_UPSTREAM_ERROR
  if (!isUpstreamFailure || segments.length !== MANIFEST_SEGMENTS) return
  recordSourceFailure(segments[0] ?? '').catch((markError: unknown) => {
    logger.warn({ err: markError }, 'Source failure mark skipped')
  })
}

/**
 * Proxies one signed streaming request for the player.
 *
 * @remarks
 * **Request**
 *
 * | Source | Field | Type | Required | Description |
 * |--------|-------|------|----------|-------------|
 * | Params | `path` | `string` | Yes | Catch-all segments (see shapes above) |
 * | Query | `height` | `number` | No | Master playlist only: keep the variants of this height |
 * | Query | `audio` | `string` | No | Master playlist only: keep the audio of this language tag |
 * | Header | `Range` | `string` | No | Forwarded upstream for byte-range serving |
 *
 * **Success response** — NOT a JSON envelope: a raw media response
 * (`200`/`206` for streams with `Content-Range`/`Content-Length`,
 * `application/vnd.apple.mpegurl` for rewritten playlists, `text/vtt` for
 * subtitle tracks).
 *
 * **Error responses** (JSON envelope: `{ data: null, status, error, code, meta }`)
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | Malformed path shape (bad id/expiry/hmac/kind/blob) or malformed `Range` |
 * | 400 | `STREAM_SOURCE_INVALID` | A sealed payload did not unseal to an absolute http(s) URL |
 * | 400 | `STREAM_HOST_NOT_ALLOWED` | Upstream host outside the per-host allow-list (SSRF guard) |
 * | 401 | `SIGNATURE_INVALID` | HMAC mismatch, foreign source, or expired URL |
 * | 404 | `STREAM_NOT_CONFIGURED` | `STREAM_SIGNING_SECRET` is not configured |
 * | 404 | `STREAM_SOURCE_NOT_FOUND` | No cached source for the signed ref |
 * | 404 | `STREAM_SUBTITLE_UNAVAILABLE` | A subtitle (`vtt`) answered 4xx upstream; retrying cannot help |
 * | 500 | `DB_ERROR` | Database lookup failed |
 * | 503 | `STREAM_UPSTREAM_ERROR` | Upstream fetch failed after the s1→s2 fallback |
 *
 * @example
 * ```bash
 * curl -H 'Range: bytes=0-999' \
 *   "http://localhost:4321/api/stream/42/1700086400/<hmac>/seg/<blob>"
 * ```
 */
const handleGet: APIRoute = withZodValidation(streamRequestSchema)(async ({
  request,
  validated,
}) => {
  try {
    return await streamingService.handleStreamRequest(
      request,
      validated.params.path,
      validated.query
    )
  } catch (error) {
    // A viewer who left aborts the upstream fetch: not the source's fault.
    if (!request.signal.aborted)
      markManifestFailure(error, validated.params.path)
    const { payload, headers } = createErrorResponse(error)
    return jsonResponse(payload, headers, payload.status)
  }
})

/**
 * `GET` with CORS and edge-cache policy: the Cast receiver reads manifests, segments and keys from
 * its own origin, so every answer (errors included) is readable cross-origin.
 */
export const GET: APIRoute = async (context) => {
  const response = await handleGet(context)
  // Only a full 200 may be shared: errors and partials never reach the edge cache.
  if (response.status !== 200) {
    response.headers.set('Cache-Control', STREAM_NO_STORE_CACHE_CONTROL)
  }
  return withStreamCors(response)
}

/** CORS preflight for partial (`Range`) reads by a media receiver. */
export const OPTIONS: APIRoute = () => createStreamPreflightResponse()
