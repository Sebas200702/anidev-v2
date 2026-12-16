/**
 * Layout constants for the bento media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/constants
 */
import type { MediaCategory, TileShape } from './types'

/**
 * Grid span utilities per tile shape. No span exceeds the 2-column mobile
 * grid; the hero spans all 4 columns from md.
 */
export const TILE_SPAN_CLASSES: Record<TileShape, string> = {
  featured: 'col-span-2 md:col-span-4 md:row-span-2',
  // A lone wide image as a banner across the grid.
  strip: 'col-span-2 md:col-span-4',
  // One large cover beside four small ones fills a 4×4 band.
  big: 'col-span-2 row-span-4',
  // A lone poster beside two stacked wide tiles fills a 4×2 band.
  block: 'col-span-2 row-span-2',
  tall: 'row-span-2',
  wide: 'col-span-2',
  base: '',
}

/** `sizes` of each shape's image; the rest draw a quarter (half on mobile). */
export const TILE_SIZES: Partial<Record<TileShape, string>> = {
  featured: '(min-width: 1280px) 66vw, 100vw',
  strip: '(min-width: 1280px) 66vw, 100vw',
  big: '(min-width: 768px) 40vw, 100vw',
}

/**
 * Tiles that get a blurred preview. Previews load eagerly, so a gallery of
 * hundreds of images would request them all at once; later tiles show the
 * placeholder plate until their image nears the viewport.
 */
export const PREVIEW_TILES = 8

/** Column counts the gallery grid renders (mobile, md+). */
export const GRID_COLUMNS = [2, 4] as const

/** Image viewer group the gallery's image tiles belong to. */
export const VIEWER_GROUP = 'anime-media'

/** Chip labels, in the order the chips render. */
export const MEDIA_CATEGORY_LABELS: Record<MediaCategory, string> = {
  posters: 'Posters',
  covers: 'Covers',
  backgrounds: 'Backgrounds',
  banners: 'Banners',
  art: 'Art & logos',
  videos: 'Videos',
}

/** Asset types with their own category; any other image type is `art`. */
export const MEDIA_TYPE_CATEGORIES: Record<string, MediaCategory> = {
  poster: 'posters',
  cover: 'covers',
  volume: 'covers',
  background: 'backgrounds',
  banner: 'banners',
  trailer: 'videos',
  video: 'videos',
}

/** Tile label per asset type, where the raw type reads poorly. */
export const MEDIA_TYPE_LABELS: Record<string, string> = {
  clearart: 'Clear art',
  clearlogo: 'Logo',
}
