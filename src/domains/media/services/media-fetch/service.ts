/**
 * @module domains/media/services/media-fetch/service
 * @remarks Fetches remote media assets over HTTP with per-host headers
 * ({@link upstreamHeaders}) for upstream CDN compatibility. Used by {@link mediaService.fetchImageBuffer} in the optimization pipeline.
 */
import { UpstreamThrottledError } from '@media/errors'
import { withIdleTimeout } from '@http/idle-timeout'
import { DomainError, InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { assertValidRangeHeader } from './assert-range'
import { MAX_RAW_MEDIA_BYTES, withByteBudget } from './byte-budget'
import { fetchWithHandshakeTimeout, hostKey } from './handshake-fetch'
import { upstreamHeaders } from './headers'
import { THROTTLED_STATUSES } from './limits'
import { clampRange } from './range'
import type { FetchMediaOptions, FetchedMediaStream } from './types'
import { requestWithRetry } from './upstream-request'

export { assertValidRangeHeader }
export { fetchMediaAsset } from './fetch-asset'

/**
 * Streams a remote media resource without buffering the full payload.
 *
 * @remarks Forwards an optional `Range` header upstream, narrowed to
 * `MEDIA_RANGE_BUDGET_BYTES` (`clampRange`) so a large file streams as a
 * chain of `206` chunks, and propagates the partial response (status,
 * `Content-Range`, `Content-Length`). Enforces
 * {@link MAX_RAW_MEDIA_BYTES} twice: a declared `content-length` over budget
 * aborts with a typed {@link InfraError} before streaming, and a counting
 * transform aborts mid-stream when an unknown-length body exceeds it.
 * @param mediaUrl - Absolute URL of the remote asset
 * @param options - Optional abort signal, Accept override, and Range passthrough
 * @returns Stream plus normalized MIME type and range metadata
 * @throws {DomainError} When the URL is unsafe (pre- or post-redirect)
 * @throws {InfraError} When the remote request fails or exceeds the byte budget
 * @see {@link fetchRawMedia} for the raw proxy consumer
 * @example
 * ```typescript
 * const { stream, status, contentRange } = await fetchMediaStream(url, {
 *   range: request.headers.get('range') ?? undefined,
 * })
 * ```
 */
export const fetchMediaStream = async (
  mediaUrl: string,
  { signal, accept = '*/*', range, maxBytes }: FetchMediaOptions = {}
): Promise<FetchedMediaStream> => {
  if (range) assertValidRangeHeader(range)
  const budget = maxBytes ?? MAX_RAW_MEDIA_BYTES
  try {
    const request = () =>
      fetchWithHandshakeTimeout(
        mediaUrl,
        {
          headers: {
            ...upstreamHeaders(mediaUrl, accept),
            ...(range ? { Range: clampRange(range, maxBytes) } : {}),
          },
        },
        signal
      )
    // At most HOST_MAX_CONCURRENT handshakes per host; 429/502/503/504 are
    // retried with jittered backoff (the slot is free while waiting).
    const response = await requestWithRetry(hostKey(mediaUrl), request, signal)

    if (response.status === 416) {
      throw new DomainError(
        ErrorCodes.RANGE_NOT_SATISFIABLE,
        'Requested range not satisfiable',
        { url: mediaUrl, range }
      )
    }

    if (THROTTLED_STATUSES.has(response.status)) {
      await response.body?.cancel().catch(() => {})
      throw new UpstreamThrottledError('Upstream media host is throttling', {
        status: response.status,
        url: mediaUrl,
      })
    }

    if (!response.ok) {
      await response.body?.cancel().catch(() => {})
      throw new InfraError(
        ErrorCodes.EXTERNAL_API_ERROR,
        `Failed to fetch media: ${response.statusText}`,
        { status: response.status, url: mediaUrl }
      )
    }

    const declaredLength = response.headers.get('content-length')
    if (declaredLength !== null && Number(declaredLength) > budget) {
      throw new InfraError(
        ErrorCodes.EXTERNAL_API_ERROR,
        'Media payload exceeds byte budget',
        { url: mediaUrl, size: Number(declaredLength) }
      )
    }

    if (!response.body) {
      throw new InfraError(
        ErrorCodes.EXTERNAL_API_ERROR,
        'Upstream response has no body',
        { url: mediaUrl }
      )
    }

    const contentType =
      response.headers.get('content-type') ?? 'application/octet-stream'

    return {
      stream: withByteBudget(
        withIdleTimeout(response.body as ReadableStream<Uint8Array>),
        budget,
        mediaUrl
      ),
      mimeType: contentType.split(';')[0]?.trim() || 'application/octet-stream',
      status: response.status,
      contentRange: response.headers.get('content-range'),
      contentLength: response.headers.get('content-length'),
    }
  } catch (error) {
    if (error instanceof InfraError) throw error
    if (error instanceof DomainError) throw error

    throw new InfraError(
      ErrorCodes.EXTERNAL_API_ERROR,
      'Failed to fetch media',
      {
        url: mediaUrl,
        cause: error instanceof Error ? error.message : String(error),
      }
    )
  }
}
