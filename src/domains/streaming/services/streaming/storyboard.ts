/**
 * Response shaping for storyboard (`sb`) and sprite (`sp`) requests.
 *
 * @module domains/streaming/services/streaming/storyboard
 */
import {
  STORYBOARD_MAX_BYTES,
  STORYBOARD_SPRITE_MAX_AGE_SECONDS,
  STORYBOARD_VTT_MAX_AGE_SECONDS,
  STREAM_NO_STORE_CACHE_CONTROL,
} from '@streaming/constants'
import { streamUpstreamError } from '@streaming/errors'
import { rewriteStoryboardVtt } from '@streaming/playlist'
import type { StreamPathParts } from '@streaming/types/streaming-types'
import { readBoundedText } from './read-text'

/** Whether the kind is fetched directly from the provider CDN. */
export const isStoryboardKind = (kind: string): boolean =>
  kind === 'sb' || kind === 'sp'

/**
 * Serves the rewritten storyboard VTT.
 *
 * @remarks The cache lifetime never outlives the signature the rewritten
 * sprite URLs inherit, and stays within the playback cache's day. Public:
 * the signed URL is identical for every viewer inside one expiry window.
 */
export const shapeStoryboardResponse = async (
  response: Response,
  upstreamUrl: string,
  parts: StreamPathParts,
  now = Date.now()
): Promise<Response> => {
  const text = await readBoundedText(response, STORYBOARD_MAX_BYTES)
  const vtt = rewriteStoryboardVtt(text, upstreamUrl, {
    sourceId: parts.sourceId,
    expiry: parts.expiry,
    hmac: parts.hmac,
  })
  const remaining = Math.floor(Number(parts.expiry) - now / 1000)
  const maxAge = Math.max(
    0,
    Math.min(STORYBOARD_VTT_MAX_AGE_SECONDS, remaining)
  )
  return new Response(vtt, {
    status: 200,
    headers: {
      'Content-Type': 'text/vtt; charset=utf-8',
      'Cache-Control': `public, max-age=${maxAge}`,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

/** Streams a sprite through; anything that is not an image is refused. */
export const shapeSpriteResponse = (response: Response): Response => {
  const mime = response.headers.get('content-type')?.split(';')[0]?.trim() ?? ''
  if (!mime.startsWith('image/')) {
    throw streamUpstreamError({ reason: 'storyboard-sprite-not-image' })
  }
  const length = response.headers.get('content-length')
  return new Response(response.body, {
    status: response.status,
    headers: {
      'Content-Type': mime,
      'Cache-Control':
        response.status === 200
          ? `public, max-age=${STORYBOARD_SPRITE_MAX_AGE_SECONDS}`
          : STREAM_NO_STORE_CACHE_CONTROL,
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
      ...(length ? { 'Content-Length': length } : {}),
    },
  })
}
