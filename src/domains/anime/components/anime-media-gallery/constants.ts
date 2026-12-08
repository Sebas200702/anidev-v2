/**
 * Layout constants for the bento media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/constants
 */
import type { TileShape } from './types'

/**
 * Grid span utilities per tile shape. No span exceeds the 2-column mobile
 * grid; the hero spans all 4 columns from md.
 */
export const TILE_SPAN_CLASSES: Record<TileShape, string> = {
  featured: 'col-span-2 md:col-span-4 md:row-span-2',
  // A lone poster beside two stacked wide tiles fills a 4×2 band.
  block: 'col-span-2 row-span-2',
  tall: 'row-span-2',
  wide: 'col-span-2',
  base: '',
}

/** Column counts the gallery grid renders (mobile, md+). */
export const GRID_COLUMNS = [2, 4] as const

/** Image viewer group the gallery's image tiles belong to. */
export const VIEWER_GROUP = 'anime-media'
