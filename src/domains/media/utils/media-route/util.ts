/**
 * Response helpers for the `/media` route: streamed raw assets and the
 * Cache-Control choice for optimized images.
 *
 * @module domains/media/utils/media-route/util
 */
import {
  DEGRADED_CACHE_CONTROL,
  OPTIMIZED_IMAGE_CACHE_CONTROL,
  PLACEHOLDER_CACHE_CONTROL,
} from '@media/constants'
import {
  toRawMediaHeadResponse,
  toRawMediaResponse,
} from '@media/mappers/raw-media-response'
import { mediaService } from '@media/services/media'
import { isStreamStart } from '@media/services/media-fetch'

/** Streams a raw (video/audio) asset; a ranged stream pays once, on its first chunk. */
export const serveStreamedMedia = async (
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

  const isKept = String(parsed.entityType) !== 'music'
  return isHead
    ? toRawMediaHeadResponse(rawMedia, isKept)
    : toRawMediaResponse(rawMedia, isKept)
}

/** Cache-Control of an optimized image: degraded beats placeholder beats normal. */
export const cacheControlFor = ({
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
