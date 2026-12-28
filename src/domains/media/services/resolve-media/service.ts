/**
 * @module domains/media/services/resolve-media/service
 * @remarks Resolves the best matching {@link MediaAsset} for a parsed semantic media path.
 * Loads candidate assets from entity repositories, filters by size and optional source host,
 * then selects a single asset by 1-based index. Provider "no image" art (MAL's "?", AniList's
 * default cover) is never picked. Falls back to the entity's own placeholder when none match.
 *
 * Size filtering uses the fallback rules documented in
 * {@link module:domains/media/mappers/media-assets/mapper}: when no asset matches the requested
 * size, {@link MediaSize.DEFAULT} assets are tried next, still preferring the requested upstream
 * source but ultimately returning the highest-priority default asset to avoid serving a
 * placeholder for real rows that only store a generic size.
 */
import { resolveMediaAssets } from '@media/services/resolve-media-assets'
import type { OptimizeOptions } from '@media/utils/image/optimize-util'
import { mediaServiceConfig } from '@media/config'
import {
  mapFilteredMediaAssets,
  mapIndexedMediaAsset,
} from '@media/mappers/media-assets'
import {
  MediaType,
  type MediaAsset,
  type SemanticMediaPath,
} from '@media/types/media-types'
import { isProviderPlaceholderUrl } from '@media/utils/provider-placeholder'
import {
  getMediaPlaceholderKind,
  toMediaPlaceholderUrl,
} from '@utils/media-placeholder'
import { isUnsafeArtworkUrl } from '@media/utils/unsafe-artwork'

/** The entity's placeholder (small tier under 160px), else the generic one. */
const toPlaceholderAsset = (
  params: SemanticMediaPath,
  width?: number
): MediaAsset => {
  const kind = getMediaPlaceholderKind(params.entityType, params.mediaType)
  return {
    id: 0,
    mediaType: params.mediaType,
    src: kind
      ? toMediaPlaceholderUrl(kind, width)
      : mediaServiceConfig.defaultPlaceholderUrl,
    size: params.mediaSize,
  }
}

/**
 * Lists every usable asset for a semantic path, best first.
 *
 * @remarks The indexed asset leads; the remaining filtered assets follow in
 * priority order, then every other asset of the type (any source or size),
 * one per `src`, so a caller can move on to the next image when an upstream
 * URL fails. Holds only the placeholder when nothing matches.
 * @param params - Parsed media path segments
 * @param source - Optional upstream source filter
 * @param width - Requested width; picks the placeholder tier
 * @param onAssets - Receives the stored rows the candidates come from
 * @returns Candidates, never empty
 * @example
 * ```typescript
 * const [best, ...fallbacks] = await resolveMediaCandidates(parsedPath)
 * ```
 */
export const resolveMediaCandidates = async (
  params: SemanticMediaPath,
  source?: OptimizeOptions['source'],
  width?: number,
  onAssets?: (assets: MediaAsset[]) => void
): Promise<MediaAsset[]> => {
  const rows = await resolveMediaAssets(params)
  onAssets?.(rows)
  const assets = rows.filter(
    ({ src }) => !isProviderPlaceholderUrl(src) && !isUnsafeArtworkUrl(src)
  )
  const filtered = mapFilteredMediaAssets({
    assets,
    mediaSize: params.mediaSize,
    source,
  })
  // A `volume` index is the volume number, already resolved to its cover.
  const index =
    params.mediaType === MediaType.VOLUME ? undefined : params.mediaId
  const picked = mapIndexedMediaAsset(filtered, index)
  if (!picked) return [toPlaceholderAsset(params, width)]

  const seen = new Set<string>()
  return [picked, ...filtered, ...assets].filter(({ src }) => {
    if (seen.has(src)) return false
    seen.add(src)
    return true
  })
}

/**
 * Resolves the best matching media asset for a semantic path.
 *
 * @remarks First entry of {@link resolveMediaCandidates}.
 * @param params - Parsed media path segments
 * @param source - Optional upstream source filter applied before index selection
 * @returns Selected {@link MediaAsset} or a placeholder when none match
 * @throws May propagate repository or asset resolution failures
 * @see {@link mediaServiceConfig.defaultPlaceholderUrl} for fallback `src`
 * @example
 * ```typescript
 * const asset = await resolveMedia(parsedPath, 'myanimelist')
 * ```
 */
export const resolveMedia = async (
  params: SemanticMediaPath,
  source?: OptimizeOptions['source']
): Promise<MediaAsset> => {
  const [best] = await resolveMediaCandidates(params, source)
  return best ?? toPlaceholderAsset(params)
}
