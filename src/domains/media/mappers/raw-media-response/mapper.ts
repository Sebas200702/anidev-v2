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

const TOTAL_SIZE = /\/(\d+)$/

/**
 * Builds the answer to a `HEAD` request from a one-byte probe of the asset.
 *
 * @param rawMedia - Result of fetching `bytes=0-0`
 * @returns `200` with the full `Content-Length` (taken from `Content-Range`)
 * and `Accept-Ranges: bytes`, and no body
 */
export const toRawMediaHeadResponse = (rawMedia: RawMediaStream): Response => {
  rawMedia.stream.cancel().catch(() => {})
  const total = TOTAL_SIZE.exec(rawMedia.contentRange ?? '')?.[1]
  return new Response(null, {
    status: 200,
    headers: {
      'Content-Type': rawMedia.mimeType,
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
      ...((total ?? rawMedia.contentLength)
        ? { 'Content-Length': (total ?? rawMedia.contentLength) as string }
        : {}),
    },
  })
}
