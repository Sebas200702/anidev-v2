/**
 * Public exports for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery
 */

export { default as AnimeMediaGallery } from './anime-media-gallery.astro'
export {
  getGalleryFilters,
  isVideoMedia,
  splitGalleryMedia,
} from './helpers'
export { initMediaGallery } from './script'
export type { GalleryFilter, GalleryFilterId } from './types'
