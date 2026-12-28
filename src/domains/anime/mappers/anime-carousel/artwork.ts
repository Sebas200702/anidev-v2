/**
 * Picks the artwork variants an anime may rotate through.
 *
 * @module domains/anime/mappers/anime-carousel/artwork
 */
import { ARTWORK_POOL_LIMIT, type ArtworkMinSize } from '@anime/constants'
import { detectMediaSource } from '@media/mappers/media-assets'
import type { MediaAsset } from '@media/types'
import { isUnsafeArtworkUrl } from '@media/utils/unsafe-artwork'

/** A rotation candidate and its 1-based slot in the media route. */
export interface ArtworkCandidate {
  type: string
  asset: MediaAsset
  /** Position among assets of the same type, size and source (route `index`). */
  index: number
}

/** Size label the media route resolves an asset to. */
const sizeOf = (size: string | null): string =>
  size === 'small' || size === 'large' ? size : 'default'

/** Tells whether a *measured* image is under the floor; unknown never is. */
const isTooSmall = (
  { width, height }: MediaAsset,
  min: ArtworkMinSize
): boolean =>
  typeof width === 'number' &&
  typeof height === 'number' &&
  (width < min.width || height < min.height)

/**
 * Keeps the backgrounds without a printed title when there are any.
 *
 * @remarks
 * A language on a background means it has text on it, usually the logo, and
 * the repository lists English first. Every consumer writes its own title on
 * top, so those only serve as a fallback.
 */
const preferClean = (assets: MediaAsset[]): MediaAsset[] => {
  const clean = assets.filter(({ language }) => !language)
  return clean.length > 0 ? clean : assets
}

/**
 * Lists every variant worth rotating, in preference order.
 *
 * @remarks
 * Drops only images measured below `min`; unmeasured ones stay. The `index`
 * mirrors how `/media/...` filters by size and source, so the URL built from
 * it serves exactly that variant. An empty result means nothing passed the
 * floor and the caller should fall back to its single best asset.
 * Backgrounds go through {@link preferClean}.
 *
 * @param media - Every asset of the anime, in repository order
 * @param types - Media types to draw from, best first
 * @param min - Smallest acceptable size
 * @returns At most {@link ARTWORK_POOL_LIMIT} candidates
 */
export const listArtworkCandidates = (
  media: MediaAsset[],
  types: readonly string[],
  min: ArtworkMinSize
): ArtworkCandidate[] =>
  types
    .flatMap((type) => {
      const ofType = media.filter(
        (asset) => asset.mediaType === type && !isUnsafeArtworkUrl(asset.src)
      )
      const bigEnough = ofType.filter((asset) => !isTooSmall(asset, min))
      return (type === 'background' ? preferClean(bigEnough) : bigEnough).map(
        (asset) => ({
          type,
          asset,
          index:
            ofType
              .filter(
                (other) =>
                  sizeOf(other.size) === sizeOf(asset.size) &&
                  detectMediaSource(other.src) === detectMediaSource(asset.src)
              )
              .indexOf(asset) + 1,
        })
      )
    })
    .slice(0, ARTWORK_POOL_LIMIT)
