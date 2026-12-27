/**
 * The work of a cache miss: read the rows, fetch a picture, optimize it.
 *
 * @module domains/media/services/optimize-media/compute
 */
import { mediaServiceConfig } from '@media/config'
import { rememberAssetSignature } from '@media/services/asset-signature'
import { fetchImageBuffer } from '@media/services/fetch-image-buffer'
import { optimizeMediaImageBuffer } from '@media/services/image-optimizer'
import { resolveMediaCandidates } from '@media/services/resolve-media'
import type {
  MediaAsset,
  OptimizedMedia,
  SemanticMediaPath,
} from '@media/types/media-types'
import { getEntityRevision } from '@utils/entity-revision'
import type { OptimizeOptions } from '@media/utils/image/optimize-util'
import { fetchFirstAvailable } from '@media/utils/media-candidates'
import { toPictureTag } from '@media/utils/picture-tag'
import { degradeIfQueueFull, isBacklogFull } from './degrade'
import { fetchFallback, isArtwork } from './fallback'
import { fetchOwn } from './pick'
import type { OptimizeMediaHooks } from './types'

/** What to read before the rows, so the signature never claims too much. */
const knownRevision = ({ entityType, entityId }: SemanticMediaPath) =>
  getEntityRevision(entityType, entityId) ?? 0

/** Optimizes fetched bytes, or gives up when the queue is too long. */
const render = async (
  buffer: Buffer,
  options: OptimizeOptions
): Promise<OptimizedMedia> => {
  const degraded = degradeIfQueueFull(buffer, options.width)
  if (degraded) return degraded
  if (!isBacklogFull(options.width)) {
    return optimizeMediaImageBuffer(buffer, options)
  }
  const placeholder = await fetchImageBuffer(
    mediaServiceConfig.defaultPlaceholderUrl
  )
  return { buffer: placeholder, mimeType: 'image/webp', isDegraded: true }
}

/**
 * Builds the picture of a slot from the rows stored right now.
 *
 * @remarks The signature the bytes are filed under comes from those same
 * rows. A named picture no row has any more is reported as `isGone` before
 * anything is fetched.
 */
export const computeMedia = async (
  params: SemanticMediaPath,
  requested: OptimizeOptions,
  hooks: OptimizeMediaHooks
): Promise<OptimizedMedia> => {
  await hooks.onCacheMiss?.()
  let rows: MediaAsset[] | undefined
  const revision = knownRevision(params)
  const candidates = await resolveMediaCandidates(
    params,
    requested.source,
    requested.width,
    (found) => {
      rows = found
    }
  )
  const stored = rows && (await rememberAssetSignature(params, rows, revision))
  const { pin } = requested
  if (pin && !candidates.some(({ src }) => toPictureTag(src) === pin)) {
    return { buffer: Buffer.alloc(0), mimeType: '', isGone: true }
  }
  const signed = !pin && stored ? { asset: stored.hash } : {}
  const options = { ...requested, ...signed }

  const placeholderUrl = mediaServiceConfig.defaultPlaceholderUrl
  const hasArtwork = candidates.some((asset) =>
    isArtwork(asset, placeholderUrl)
  )
  const { own, isSubstitute } = hasArtwork
    ? await fetchOwn(params, options, candidates, fetchImageBuffer)
    : { own: undefined, isSubstitute: false }
  const fallback =
    own ?? (await fetchFallback(params, placeholderUrl, fetchImageBuffer))
  // No stand-in either: the slot's own placeholder, when it has one.
  const fetched =
    fallback ??
    (hasArtwork
      ? undefined
      : await fetchFirstAvailable(candidates, fetchImageBuffer))
  const buffer = fetched?.buffer ?? (await fetchImageBuffer(placeholderUrl))
  const isPlaceholder = !fetched || !isArtwork(fetched.asset, placeholderUrl)
  const media = { ...(await render(buffer, options)), ...signed }
  if (isPlaceholder) return { ...media, isPlaceholder }
  // A later source answering for one that failed is not the slot's picture.
  const isStandIn = isSubstitute || !!own?.isAfterOutage || (!own && !!fallback)
  return isStandIn ? { ...media, isFallback: true } : media
}
