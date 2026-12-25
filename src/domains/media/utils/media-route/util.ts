/**
 * Response helpers for the `/media` route: streamed raw assets and the
 * Cache-Control choice for optimized images.
 *
 * @module domains/media/utils/media-route/util
 */
import {
  DEGRADED_CACHE_CONTROL,
  FALLBACK_CACHE_CONTROL,
  OPTIMIZED_IMAGE_CACHE_CONTROL,
  PLACEHOLDER_CACHE_CONTROL,
} from '@media/constants'
import {
  toEdgeMediaResponse,
  toRawMediaHeadResponse,
  toRawMediaResponse,
} from '@media/mappers/raw-media-response'
import { mediaService } from '@media/services/media'
import { isStreamStart } from '@media/services/media-fetch'
import {
  findEdgeCopy,
  readWholeFile,
  WARM_HEADER,
} from '@media/services/music-edge'

const NOT_KEPT = { 'Cache-Control': 'private, no-store' }

/** Streams a raw (video/audio) asset; a ranged stream pays once, on its first chunk. */
export const serveStreamedMedia = async (
  request: Request,
  parsed: NonNullable<ReturnType<typeof mediaService.parsePath>>,
  query: { version?: string; resolution?: string },
  chargeMiss: () => Promise<unknown>,
  isFull = false
): Promise<Response> => {
  const isMusic = String(parsed.entityType) === 'music'
  const isHead = request.method === 'HEAD'
  const range = isHead
    ? 'bytes=0-0'
    : (request.headers.get('range') ?? undefined)
  // The follow-up chunks of the same playback must not drain the strict budget.
  if (isFull || isStreamStart(range)) await chargeMiss()
  if (isMusic && !isFull && !isHead && isStreamStart(range)) {
    const copy = await findEdgeCopy(request)
    if (request.headers.has(WARM_HEADER))
      return new Response(null, { status: 204, headers: NOT_KEPT })
    if (copy)
      return new Response(null, {
        status: 302,
        headers: { ...NOT_KEPT, Location: copy },
      })
  }
  const rawMedia = await mediaService.fetchRawMedia(parsed, {
    version: query.version,
    resolution: query.resolution,
    ...(isFull ? { isWhole: true } : { range }),
    signal: request.signal,
  })

  if (isFull && !isHead && rawMedia.status === 200) {
    const file = await readWholeFile(rawMedia)
    if (file) return toEdgeMediaResponse(rawMedia, file)
  }
  const isKept = !isMusic
  return isHead
    ? toRawMediaHeadResponse(rawMedia, isKept)
    : toRawMediaResponse(rawMedia, isKept)
}

/** Cache-Control of an optimized image: degraded beats placeholder beats normal. */
export const cacheControlFor = ({
  isDegraded,
  isPlaceholder,
  isFallback,
}: {
  isDegraded?: boolean
  isPlaceholder?: boolean
  isFallback?: boolean
}): string => {
  if (isDegraded) return DEGRADED_CACHE_CONTROL
  if (isPlaceholder) return PLACEHOLDER_CACHE_CONTROL
  if (isFallback) return FALLBACK_CACHE_CONTROL
  return OPTIMIZED_IMAGE_CACHE_CONTROL
}
