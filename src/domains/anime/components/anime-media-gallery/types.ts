/**
 * Types for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/types
 */
import type { AnimeMediaItem } from '@anime/types'
import type { MediaCredit } from '@media/mappers/magazine-gallery'

/** A gallery image; `label` replaces the type name (`Vol. 3`). */
export type GalleryItem = AnimeMediaItem & {
  label?: string
  /** Attribution its licence asks for, shown under the grid. */
  credit?: MediaCredit
}

/** Gallery category of an asset; also the `data-media-kind` of its tile. */
export type MediaCategory =
  'posters' | 'covers' | 'backgrounds' | 'banners' | 'art' | 'videos'

/** Gallery filter id: every category, plus `all`. */
export type GalleryFilterId = 'all' | MediaCategory

/** One filter chip. */
export interface GalleryFilter {
  id: GalleryFilterId
  label: string
  /** Tiles the chip matches. */
  count: number
}

/**
 * Bento tile shape, in grid cells (columns × rows):
 * `featured` 4×2, `strip` 4×1, `big` 2×4, `block` 2×2, `tall` 1×2, `wide` 2×1, `base` 1×1.
 */
export type TileShape =
  'featured' | 'strip' | 'big' | 'block' | 'tall' | 'wide' | 'base'

/** One gallery item with the shape it takes in the bento grid. */
export interface BentoTile {
  item: GalleryItem
  shape: TileShape
}
