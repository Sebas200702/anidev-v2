/**
 * Public exports for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery
 */

export { default as AnimeMediaGallery } from './anime-media-gallery.astro'
export { buildBentoTiles, getDownloadName, getTileShape } from './bento'
export { TILE_SPAN_CLASSES, VIEWER_GROUP } from './constants'
export { getGalleryFilters, isVideoMedia } from './helpers'
export { initMediaGallery } from './script'
export type {
  BentoTile,
  GalleryFilter,
  GalleryFilterId,
  GalleryItem,
  TileShape,
} from './types'
