/**
 * Picks carousel artwork and builds its proxied `/media` URLs.
 *
 * @module domains/anime/mappers/anime-carousel/assets
 */
import {
  type ArtworkMinSize,
  CAROUSEL_BACKDROP_TYPES,
  CAROUSEL_MEDIA_SIZES,
  CAROUSEL_SOURCE_PRIORITY,
} from '@anime/constants'
import { detectMediaSource } from '@media/mappers/media-assets'
import { buildMediaUrl } from '@media/mappers/media-url'
import { toSlotTag } from '@media/utils/picture-tag'
import type { MediaAsset } from '@media/types'
import { isUnsafeArtworkUrl } from '@media/utils/unsafe-artwork'
import { listArtworkCandidates } from './artwork'

type MediaSize = (typeof CAROUSEL_MEDIA_SIZES)[number]

const resolveSize = (size: string | null): MediaSize =>
  CAROUSEL_MEDIA_SIZES.find((candidate) => candidate === size) ?? 'default'

/**
 * Picks the best asset of a type, preferring richer upstream sources.
 *
 * @param assets - Every asset attached to the anime
 * @param mediaType - Asset category (`banner`, `clearlogo`)
 * @returns The preferred asset, or `undefined` when the type is absent
 *
 * @see {@link CAROUSEL_SOURCE_PRIORITY}
 */
export const pickBestAsset = (
  assets: MediaAsset[],
  mediaType: string
): MediaAsset | undefined => {
  const matches = assets.filter(
    (asset) => asset.mediaType === mediaType && !isUnsafeArtworkUrl(asset.src)
  )
  if (matches.length === 0) return undefined

  for (const source of CAROUSEL_SOURCE_PRIORITY) {
    const found = matches.find(
      (asset) => detectMediaSource(asset.src) === source
    )
    if (found) return found
  }

  return matches[0]
}

/**
 * Proxied `/media` URL of an anime artwork asset, or `''` without one.
 *
 * @param malId - Anime id
 * @param type - Media type (`banner`, `clearlogo`, `clearart`)
 * @param asset - Asset chosen by {@link pickBestAsset}
 * @param index - 1-based slot among assets of the same type, size and source
 */
export const buildAnimeAssetUrl = (
  malId: number,
  type: string,
  asset: MediaAsset | undefined,
  index = 1
): string =>
  asset
    ? buildMediaUrl({
        entity: 'anime',
        entity_id: malId,
        type,
        size: resolveSize(asset.size),
        index,
        source: detectMediaSource(asset.src),
        version: toSlotTag(type, index, asset.src),
      })
    : ''

/** URL of the best slide backdrop ({@link CAROUSEL_BACKDROP_TYPES}). */
export const buildBackdropUrl = (
  malId: number,
  media: MediaAsset[]
): string => {
  for (const type of CAROUSEL_BACKDROP_TYPES) {
    const asset = pickBestAsset(media, type)
    if (asset) return buildAnimeAssetUrl(malId, type, asset)
  }
  return ''
}

/**
 * URLs of every variant of `types` worth rotating through.
 *
 * @param malId - Anime id
 * @param media - Every asset of the anime
 * @param types - Media types to draw from, best first
 * @param min - Smallest acceptable size
 * @returns URLs of the variants over the floor (empty when none passes)
 */
export const buildArtworkPool = (
  malId: number,
  media: MediaAsset[],
  types: readonly string[],
  min: ArtworkMinSize
): string[] =>
  listArtworkCandidates(media, types, min).map(({ type, asset, index }) =>
    buildAnimeAssetUrl(malId, type, asset, index)
  )
