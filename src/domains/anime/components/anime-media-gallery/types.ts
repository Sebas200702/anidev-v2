/**
 * Types for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/types
 */
import type { AnimeMediaItem } from '@anime/types'

/** Gallery filter id; also the `data-media-kind` a tile is matched against. */
export type GalleryFilterId = 'all' | 'videos' | 'images'

/** One filter chip. */
export interface GalleryFilter {
  id: GalleryFilterId
  label: string
}

/**
 * Bento tile shape, in grid cells (columns × rows):
 * `featured` 2×2, `tall` 1×2, `wide` 2×1, `base` 1×1.
 */
export type TileShape = 'featured' | 'block' | 'tall' | 'wide' | 'base'

/** One gallery item with the shape it takes in the bento grid. */
export interface BentoTile {
  item: AnimeMediaItem
  shape: TileShape
}
