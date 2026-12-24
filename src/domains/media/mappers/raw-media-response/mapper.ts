/**
 * Maps a streamed upstream asset to the `/media` HTTP response.
 *
 * @module domains/media/mappers/raw-media-response/mapper
 */
import type { RawMediaStream } from '@media/types'

const A_DAY = 'public, max-age=86400'
/** Music never takes room on the viewer's disk. */
const NOT_KEPT = 'private, no-store'

const cacheControl = (isKept: boolean) => (isKept ? A_DAY : NOT_KEPT)

/**
 * Builds the streamed response for raw media (audio/video), forwarding the
 * byte-range headers and the `nosniff`/inline hardening.
 *
 * @param rawMedia - Result of {@link fetchRawMedia}
 * @param isKept - Whether the browser may store it
 * @returns `206` for partial content, otherwise `200`
 * @example
 * ```typescript
 * return toRawMediaResponse(await mediaService.fetchRawMedia(parsed))
 * ```
 */
export const toRawMediaResponse = (
  rawMedia: RawMediaStream,
  isKept = true
): Response =>
  new Response(rawMedia.stream, {
    status: rawMedia.status === 206 ? 206 : 200,
    headers: {
      'Content-Type': rawMedia.mimeType,
      'Cache-Control': cacheControl(isKept),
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

/** Whole file the CDN keeps for a month and the viewer's browser does not. */
export const toEdgeMediaResponse = (
  { mimeType }: RawMediaStream,
  file: Uint8Array<ArrayBuffer>
): Response => {
  const response = new Response(file, {
    headers: {
      'Content-Type': mimeType,
      'Content-Length': String(file.byteLength),
      'Cache-Control': NOT_KEPT,
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
      'Accept-Ranges': 'bytes',
    },
  })
  response.headers.set(
    'Cloudflare-CDN-Cache-Control',
    'public, max-age=2592000'
  )
  return response
}

const TOTAL_SIZE = /\/(\d+)$/

/**
 * Builds the answer to a `HEAD` request from a one-byte probe of the asset.
 *
 * @param rawMedia - Result of fetching `bytes=0-0`
 * @returns `200` with the full `Content-Length` (taken from `Content-Range`)
 * and `Accept-Ranges: bytes`, and no body
 */
export const toRawMediaHeadResponse = (
  rawMedia: RawMediaStream,
  isKept = true
): Response => {
  rawMedia.stream.cancel().catch(() => {})
  const total = TOTAL_SIZE.exec(rawMedia.contentRange ?? '')?.[1]
  return new Response(null, {
    status: 200,
    headers: {
      'Content-Type': rawMedia.mimeType,
      'Cache-Control': cacheControl(isKept),
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
      ...((total ?? rawMedia.contentLength)
        ? { 'Content-Length': (total ?? rawMedia.contentLength) as string }
        : {}),
    },
  })
}
