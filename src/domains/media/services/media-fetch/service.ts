/**
 * @module domains/media/services/media-fetch/service
 * @remarks Fetches remote media assets over HTTP with per-host headers
 * ({@link upstreamHeaders}) for upstream CDN compatibility. Used by {@link mediaService.fetchImageBuffer} in the optimization pipeline.
 */
import { ErrorCodes } from '@shared/errors/codes'
import { DomainError, InfraError } from '@shared/errors/app-error'
import { MEDIA_FETCH_HANDSHAKE_TIMEOUT_MS } from '@media/constants'
import { upstreamHeaders } from './headers'
import { clampRange } from './range'
import { fetchFollowingSafeRedirects } from './redirects'
import { THROTTLED_STATUSES } from './limits'
import { requestWithRetry } from './upstream-request'
import { UpstreamThrottledError } from '@media/errors'
import type {
  FetchMediaOptions,
  FetchedMediaAsset,
  FetchedMediaStream,
} from './types'

/** Maximum proxied raw payload in bytes (25 MiB). */
const MAX_RAW_MEDIA_BYTES = 25 * 1024 * 1024

const RANGE_SPEC = String.raw`(?:\d+-\d*|-\d+)`

/** Single or multi byte-range header (`bytes=0-99`, `bytes=-500`, `bytes=10-`). */
const RANGE_HEADER_PATTERN = new RegExp(
  String.raw`^bytes=${RANGE_SPEC}(?:,\s*${RANGE_SPEC})*$`
)

/**
 * Checks that a `Range` header is syntactically valid before forwarding it.
 *
 * @param range - Raw client `Range` header value
 * @throws {DomainError} `VALIDATION_ERROR` (HTTP 400) for malformed or inverted ranges
 * @internal
 */
export const assertValidRangeHeader = (range: string): void => {
  const isInverted = range
    .slice('bytes='.length)
    .split(',')
    .some((spec) => {
      const [start, end] = spec.trim().split('-')
      return Boolean(start) && Boolean(end) && Number(start) > Number(end)
    })

  if (!RANGE_HEADER_PATTERN.test(range) || isInverted) {
    throw new DomainError(ErrorCodes.VALIDATION_ERROR, 'Invalid Range header', {
      range,
    })
  }
}

/**
 * Fetches with the timeout applied only to the response handshake.
 *
 * @remarks `AbortSignal.timeout` would also cut a long body stream. Here the
 * timer is cleared once headers arrive, so slow-but-healthy streams finish.
 * A caller-provided signal is combined with the timer (either aborts).
 * @internal
 */
const fetchWithHandshakeTimeout = async (
  mediaUrl: string,
  init: RequestInit,
  signal?: AbortSignal
): Promise<Response> => {
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(),
    MEDIA_FETCH_HANDSHAKE_TIMEOUT_MS
  )
  try {
    // The client's abort still reaches the body stream after the timer is cleared.
    return await fetchFollowingSafeRedirects(mediaUrl, {
      ...init,
      signal: signal
        ? AbortSignal.any([signal, controller.signal])
        : controller.signal,
    })
  } finally {
    clearTimeout(timer)
  }
}

/** Limiter key; an unparsable URL falls through to the safety checks later. */
const hostKey = (mediaUrl: string): string => {
  try {
    return new URL(mediaUrl).host
  } catch {
    return mediaUrl
  }
}

/**
 * Wraps an upstream byte stream with a budget guard.
 *
 * @param stream - Upstream response body
 * @param maxBytes - Budget in bytes
 * @param mediaUrl - Source URL for error context
 * @returns The same bytes unless the budget is exceeded, aborting the stream
 */
const withByteBudget = (
  stream: ReadableStream<Uint8Array>,
  maxBytes: number,
  mediaUrl: string
): ReadableStream<Uint8Array> => {
  let seen = 0
  return stream.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        seen += chunk.byteLength
        if (seen > maxBytes) {
          controller.error(
            new InfraError(
              ErrorCodes.EXTERNAL_API_ERROR,
              'Media payload exceeds byte budget',
              { url: mediaUrl, size: seen }
            )
          )
          return
        }
        controller.enqueue(chunk)
      },
    })
  )
}

/**
 * Reads a response body into a buffer without ever holding more than the budget.
 *
 * @param response - Upstream response
 * @param maxBytes - Budget in bytes
 * @param mediaUrl - Source URL for error context
 * @returns The full body
 * @throws {InfraError} When `Content-Length` or the bytes read exceed the budget
 */
const readBoundedBody = async (
  response: Response,
  maxBytes: number,
  mediaUrl: string
): Promise<Buffer> => {
  const overBudget = (size: number) =>
    new InfraError(
      ErrorCodes.EXTERNAL_API_ERROR,
      'Media payload exceeds byte budget',
      { url: mediaUrl, size }
    )

  const declared = Number(response.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > maxBytes) {
    await response.body?.cancel().catch(() => {})
    throw overBudget(declared)
  }

  if (!response.body) return Buffer.alloc(0)

  const chunks: Uint8Array[] = []
  let seen = 0
  // Leaving the loop early (the throw) cancels the stream via its iterator.
  for await (const chunk of response.body) {
    seen += chunk.byteLength
    if (seen > maxBytes) throw overBudget(seen)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

/**
 * Downloads a remote media resource and returns its bytes and MIME type.
 *
 * @remarks Sends a Chrome user agent, gzip/br accept-encoding, and a MyAnimeList referer to
 * maximize compatibility with anime CDN hosts. Non-success HTTP statuses and network failures
 * are wrapped in {@link InfraError} with {@link ErrorCodes.EXTERNAL_API_ERROR}.
 * @param mediaUrl - Absolute URL of the remote asset
 * @param options - Optional abort signal and Accept header override
 * @returns Downloaded buffer and normalized MIME type (parameters stripped from Content-Type)
 * @throws {InfraError} When the remote request fails or returns a non-success status
 * @see {@link mediaService.fetchImageBuffer} for image-specific validation after fetch
 * @example
 * ```typescript
 * const { buffer, mimeType } = await fetchMediaAsset('https://cdn.myanimelist.net/image.jpg', {
 *   accept: 'image/webp,image/*',
 * })
 * ```
 */
export const fetchMediaAsset = async (
  mediaUrl: string,
  { signal, accept = '*/*' }: FetchMediaOptions = {}
): Promise<FetchedMediaAsset> => {
  const MAX_BYTES = MAX_RAW_MEDIA_BYTES
  try {
    const response = await fetchFollowingSafeRedirects(mediaUrl, {
      signal: signal ?? AbortSignal.timeout(8000),
      headers: upstreamHeaders(mediaUrl, accept),
    })

    if (!response.ok) {
      throw new InfraError(
        ErrorCodes.EXTERNAL_API_ERROR,
        `Failed to fetch media: ${response.statusText}`,
        { status: response.status, url: mediaUrl }
      )
    }

    const buffer = await readBoundedBody(response, MAX_BYTES, mediaUrl)

    const contentType =
      response.headers.get('content-type') ?? 'application/octet-stream'

    return {
      buffer,
      mimeType: contentType.split(';')[0]?.trim() || 'application/octet-stream',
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
  { signal, accept = '*/*', range }: FetchMediaOptions = {}
): Promise<FetchedMediaStream> => {
  if (range) assertValidRangeHeader(range)
  try {
    const request = () =>
      fetchWithHandshakeTimeout(
        mediaUrl,
        {
          headers: {
            ...upstreamHeaders(mediaUrl, accept),
            ...(range ? { Range: clampRange(range) } : {}),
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
    if (
      declaredLength !== null &&
      Number(declaredLength) > MAX_RAW_MEDIA_BYTES
    ) {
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
        response.body as ReadableStream<Uint8Array>,
        MAX_RAW_MEDIA_BYTES,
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
