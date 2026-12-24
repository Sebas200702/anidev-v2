/**
 * @module domains/media/services/fetch-raw-media/service
 * @remarks Resolves and streams raw media bytes for a semantic path.
 * No optimization or transcoding is performed; bytes flow from the upstream
 * response to the client without full buffering or `tmpdir()` file caching.
 */
import { ErrorCodes } from '@shared/errors/codes'
import { DomainError } from '@shared/errors/app-error'
import { mediaServiceConfig } from '@media/config'
import { VIDEO_MEDIA_TYPE } from '@media/constants'
import { isMediaPlaceholderUrl } from '@shared/utils/media-placeholder'
import { isAllowedRawMime } from './allowed-mime'
import { fetchMediaStream } from '@media/services/media-fetch'
import { resolveMedia } from '@media/services/resolve-media'
import { mediaCache } from '@media/cache/media-cache'
import type { MediaAsset, SemanticMediaPath } from '@media/types/media-types'
import type { RawMediaStream } from '@media/types/fetch-raw-media-service-types'

export type { RawMediaStream }

/** Largest file handed whole to the CDN: a full-length video fits. */
const MAX_WHOLE_BYTES = 256 * 1024 * 1024

/** Any placeholder (default or `/placeholders/{kind}.svg`) means no raw media. */
const isPlaceholderSrc = (src: string): boolean =>
  src === mediaServiceConfig.defaultPlaceholderUrl || isMediaPlaceholderUrl(src)

/**
 * Resolves and streams raw media bytes for a semantic path.
 *
 * @remarks Pipeline: resolve asset (via cached `src` meta or repositories) →
 * MIME allowlist → zero-buffer upstream stream. The resolved `src` URL stays
 * cached in {@link mediaCache} metadata; response bytes are never written to
 * disk. An optional client `Range` header is forwarded upstream and a `206`
 * partial response is propagated with its `Content-Range`. A video request
 * without `Range` is served as `bytes=0-` (first chunk, `206`).
 * @param params - Parsed media path segments, or `null` when invalid
 * @param overrides - Optional version/resolution overrides plus client range
 * @returns Upstream stream with MIME type, status, and range metadata
 * @throws {DomainError} With `INVALID_IMAGE_PATH` for null paths or
 * disallowed MIME types; with `MEDIA_NOT_FOUND` when no asset exists
 * @example
 * ```typescript
 * const raw = await fetchRawMedia(parsedPath, { range: 'bytes=0-1023' })
 * return new Response(raw.stream, { status: raw.status })
 * ```
 */
export const fetchRawMedia = async (
  params: SemanticMediaPath | null,
  overrides?: {
    version?: string
    resolution?: string
    range?: string
    /** The whole file in one answer, for the CDN to keep. */
    isWhole?: boolean
    /** Client abort: stops queued, backing-off and in-flight upstream work. */
    signal?: AbortSignal
  }
): Promise<RawMediaStream> => {
  if (!params) {
    throw new DomainError(ErrorCodes.INVALID_IMAGE_PATH, 'Invalid media path', {
      params,
    })
  }

  const mergedParams = {
    ...params,
    version: overrides?.version ?? params.version,
    resolution: overrides?.resolution ?? params.resolution,
  }

  const cachedMeta = await mediaCache.getRawMeta(mergedParams)
  const cachedSrc = cachedMeta?.src ?? null
  const src = cachedSrc && !isPlaceholderSrc(cachedSrc) ? cachedSrc : null

  let media: MediaAsset
  if (src) {
    media = { id: 0, mediaType: params.mediaType, src, size: null }
  } else {
    media = await resolveMedia(mergedParams)
    if (!isPlaceholderSrc(media.src)) {
      await mediaCache.setRawMeta(mergedParams, { src: media.src })
    }
  }

  if (isPlaceholderSrc(media.src)) {
    throw new DomainError(ErrorCodes.MEDIA_NOT_FOUND, 'Media not found', {
      params,
    })
  }

  // A video is far over the raw byte budget: without a Range some hosts
  // answer their whole body (200) or refuse. Ask for the first chunk instead,
  // so the client gets a playable 206 it can continue from.
  const isWhole = overrides?.isWhole ?? false
  const firstChunk =
    String(params.mediaType) === VIDEO_MEDIA_TYPE ? 'bytes=0-' : undefined
  const range = isWhole ? undefined : (overrides?.range ?? firstChunk)
  const fetched = await fetchMediaStream(media.src, {
    range,
    ...(isWhole ? { maxBytes: MAX_WHOLE_BYTES } : {}),
    signal: overrides?.signal,
  })

  const allowedRawMime = isAllowedRawMime(fetched.mimeType)
  if (!allowedRawMime) {
    fetched.stream.cancel().catch(() => {})
    throw new DomainError(
      ErrorCodes.INVALID_IMAGE_PATH,
      'Raw media MIME type is not allowed',
      { mimeType: fetched.mimeType }
    )
  }

  return { ...fetched, src: media.src }
}
