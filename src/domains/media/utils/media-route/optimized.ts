/**
 * The optimized-picture branch of the `/media` route.
 *
 * @module domains/media/utils/media-route/optimized
 */
import { mediaCache } from '@media/cache/media-cache'
import {
  PLACEHOLDER_CACHE_CONTROL,
  TAGGED_IMAGE_CACHE_CONTROL,
} from '@media/constants'
import { getAssetSignature, toAssetETag } from '@media/services/asset-signature'
import { mediaService } from '@media/services/media'
import type { SemanticMediaPath } from '@media/types/media-types'
import { normalizeOptimizeOptions } from '@media/utils/image/optimize-util'
import { isPickedSlot } from '@media/utils/picture-tag'
import { isStaleMediaRevision } from '@utils/media-revision'
import { isReadAt, readCurrentRevision } from './revision'
import {
  isMatch,
  notFound,
  type OptimizedQuery,
  redirectUntagged,
  refuse,
} from './answers'
import { cacheControlFor } from './util'

/**
 * Signature of the slot, or the answer that ends the request here: a slot
 * holding only blocked artwork is not found (before the ETag and the disk
 * cache, which may still hold a copy), and a tag the URL names that cannot be
 * answered is redirected, since a picked slot has no one picture a tag could
 * name and a removed picture is in no row.
 */
const readSlotHash = async (
  request: Request,
  parsed: SemanticMediaPath,
  pin: string | undefined,
  onRead: () => Promise<void>
): Promise<Response | { hash: string; revision: number }> => {
  const isNamed = pin !== undefined
  if (isNamed && isPickedSlot(parsed.mediaType, parsed.mediaId)) {
    return redirectUntagged(request.url)
  }
  const signature = await getAssetSignature(parsed, {
    tag: pin,
    // Before renewing a year-long answer the rows are read again.
    isForced: isNamed && request.headers.has('if-none-match'),
    onRead,
  })
  if (signature.isBlocked) return notFound()
  return !isNamed || signature.tags.includes(pin)
    ? signature
    : redirectUntagged(request.url)
}

/**
 * Serves an optimized picture, or `304` when the caller already holds it.
 *
 * @remarks Only real artwork is tagged, so a `304` never prolongs a stand-in.
 * It is answered before any fetch, transform or miss-budget charge. An
 * unknown `r` gets a short lifetime, so made-up URLs do not linger. A `v`
 * names one stored picture: it is served from wherever it now sits and kept
 * for a year, while a `v` no picture has is redirected, never answered with
 * other bytes. An `e` naming the entity's current revision also keeps the
 * answer a year; an older one, or none, keeps the short lifetime.
 */
export const serveOptimizedMedia = async (
  request: Request,
  parsed: NonNullable<ReturnType<typeof mediaService.parsePath>>,
  query: OptimizedQuery,
  onCacheMiss: () => Promise<void>
): Promise<Response> => {
  const { w: width, q: quality, source, on: surface, r, v: pin, e } = query
  // One charge per request, for rows, bytes or both.
  let charged: Promise<void> | undefined
  const charge = () => (charged ??= onCacheMiss())
  const isNamed = pin !== undefined
  const short = isStaleMediaRevision(r)
  // Asked first: a newer revision also changes what the slot is signed with.
  const current =
    short || pin ? undefined : await readCurrentRevision(parsed, e, charge)
  const signature = await readSlotHash(request, parsed, pin, charge)
  if (signature instanceof Response) return signature
  const asset = isNamed ? undefined : signature.hash
  const isCurrent = isReadAt(signature, current)
  const options = { width, quality, source, surface, asset, pin }
  const toETag = (signature?: string) =>
    toAssetETag(
      mediaCache.key(
        parsed,
        normalizeOptimizeOptions({ ...options, asset: signature })
      )
    )
  const etag = toETag(asset)
  // A named picture or a current revision: this URL never changes its bytes.
  const long = isNamed || isCurrent ? TAGGED_IMAGE_CACHE_CONTROL : undefined
  const fixed = short ? PLACEHOLDER_CACHE_CONTROL : long
  if (isMatch(request.headers.get('if-none-match'), etag)) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        'Cache-Control': fixed ?? cacheControlFor({}),
      },
    })
  }

  const image = await mediaService.optimizeMedia(parsed, options, {
    onCacheMiss: charge,
  })
  const refused = refuse(request.url, query, image)
  if (refused) return refused
  const body = new Uint8Array(
    image.buffer.buffer as ArrayBuffer,
    image.buffer.byteOffset,
    image.buffer.byteLength
  )
  const { isPlaceholder, isDegraded, isFallback } = image
  const isStandIn = isPlaceholder || isDegraded || isFallback
  const cacheControl = cacheControlFor(image)
  return new Response(body, {
    headers: {
      'Content-Type': image.mimeType,
      // A stand-in's own policy is already as short or shorter.
      'Cache-Control': isStandIn ? cacheControl : (fixed ?? cacheControl),
      'X-Content-Type-Options': 'nosniff',
      // Of the rows these bytes came from, which may be newer than asked.
      ...(isStandIn ? {} : { ETag: toETag(image.asset ?? asset) }),
    },
  })
}
