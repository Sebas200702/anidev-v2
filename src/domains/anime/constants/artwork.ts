/**
 * Artwork rotation constants of the anime domain.
 *
 * @module domains/anime/constants/artwork
 */

/** Smallest acceptable size (px) of a rotating artwork. */
export interface ArtworkMinSize {
  width: number
  height: number
}

/**
 * Floor below which an image is too small to rotate in.
 *
 * @remarks
 * Deliberately lenient so as few good images as possible are dropped:
 * - `backdrop` keeps TVDB 1280×720 and 1920×1080 backgrounds and drops
 *   AniList's 1900×400 strips (blown up 2–4× by `object-cover`) and thumbnails.
 * - `clearart` keeps anything bigger than a thumbnail.
 * Images whose size is unknown (`null`) are never dropped.
 */
export const ARTWORK_MIN_SIZE = {
  backdrop: { width: 1000, height: 500 },
  clearart: { width: 500, height: 300 },
} as const satisfies Record<string, ArtworkMinSize>

/** Most rotation candidates kept per anime (bounds the cached pool). */
export const ARTWORK_POOL_LIMIT = 8
