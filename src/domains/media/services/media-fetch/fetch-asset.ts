/**
 * Buffered media download (bounded body) for the optimization pipeline.
 *
 * @module domains/media/services/media-fetch/fetch-asset
 */
import { singleFlight } from '@lib/cache/single-flight'
import { UpstreamThrottledError } from '@media/errors'
import { DomainError, InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { MAX_RAW_MEDIA_BYTES, readBoundedBody } from './byte-budget'
import { hostKey } from './handshake-fetch'
import { isWikimediaUrl, upstreamHeaders } from './headers'
import { hostLimiter } from './host-limiter'
import { THROTTLED_STATUSES } from './limits'
import { fetchFollowingSafeRedirects } from './redirects'
import type { FetchMediaOptions, FetchedMediaAsset } from './types'

/** One upstream download; {@link fetchMediaAsset} documents it. */
const download = async (
  mediaUrl: string,
  { signal, accept = '*/*' }: FetchMediaOptions = {}
): Promise<FetchedMediaAsset> => {
  const MAX_BYTES = MAX_RAW_MEDIA_BYTES
  let release: (() => void) | undefined
  try {
    // Wikimedia refuses bursts; the streamed path shares these slots.
    if (isWikimediaUrl(mediaUrl)) {
      release = await hostLimiter.acquire(hostKey(mediaUrl), signal)
    }
    const response = await fetchFollowingSafeRedirects(mediaUrl, {
      signal: signal ?? AbortSignal.timeout(8000),
      headers: upstreamHeaders(mediaUrl, accept),
    })

    if (THROTTLED_STATUSES.has(response.status)) {
      await response.body?.cancel().catch(() => {})
      throw new UpstreamThrottledError('Upstream media host is throttling', {
        status: response.status,
        url: mediaUrl,
      })
    }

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
  } finally {
    release?.()
  }
}

/**
 * Downloads a remote media resource and returns its bytes and MIME type.
 *
 * @remarks Sends a Chrome user agent, gzip/br accept-encoding, and a MyAnimeList referer to
 * maximize compatibility with anime CDN hosts. Non-success HTTP statuses and network failures
 * are wrapped in {@link InfraError} with {@link ErrorCodes.EXTERNAL_API_ERROR}.
 * @param mediaUrl - Absolute URL of the remote asset
 * @param options - Optional abort signal and Accept header override
 * Callers wanting the same original at once share one download, unless they
 * pass their own `signal`. A refusal (429/503) is not retried.
 * @returns Downloaded buffer and normalized MIME type (parameters stripped from Content-Type)
 * @throws {UpstreamThrottledError} When the host answers 429 or 503
 * @throws {InfraError} When the remote request fails or returns a non-success status
 * @see {@link mediaService.fetchImageBuffer} for image-specific validation after fetch
 * @example
 * ```typescript
 * const { buffer, mimeType } = await fetchMediaAsset('https://cdn.myanimelist.net/image.jpg', {
 *   accept: 'image/webp,image/*',
 * })
 * ```
 */
export const fetchMediaAsset = (
  mediaUrl: string,
  options: FetchMediaOptions = {}
): Promise<FetchedMediaAsset> =>
  options.signal
    ? download(mediaUrl, options)
    : singleFlight(`media-original:${options.accept}:${mediaUrl}`, () =>
        download(mediaUrl, options)
      )
