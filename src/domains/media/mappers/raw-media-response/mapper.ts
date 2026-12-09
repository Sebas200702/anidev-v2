/**
 * Maps a streamed upstream asset to the `/media` HTTP response.
 *
 * @module domains/media/mappers/raw-media-response/mapper
 */
import type { RawMediaStream } from '@media/services/fetch-raw-media'

/**
 * Builds the streamed response for raw media (audio/video), forwarding the
 * byte-range headers and the `nosniff`/inline hardening.
 *
 * @param rawMedia - Result of {@link fetchRawMedia}
 * @returns `206` for partial content, otherwise `200`
 * @example
 * ```typescript
 * return toRawMediaResponse(await mediaService.fetchRawMedia(parsed))
 * ```
 */
export const toRawMediaResponse = (rawMedia: RawMediaStream): Response =>
  new Response(rawMedia.stream, {
    status: rawMedia.status === 206 ? 206 : 200,
    headers: {
      'Content-Type': rawMedia.mimeType,
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
      'Accept-Ranges': 'bytes',
      ...(rawMedia.contentRange
        ? { 'Content-Range': rawMedia.contentRange }
        : {}),
      ...(rawMedia.contentLength
        ? { 'Content-Length': rawMedia.contentLength }
        : {}),
    },
  })
