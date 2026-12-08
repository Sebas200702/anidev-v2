/**
 * Types for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/types
 */

/** Gallery filter id; also the `data-media-kind` a tile is matched against. */
export type GalleryFilterId = 'all' | 'videos' | 'images'

/** One filter chip. */
export interface GalleryFilter {
  id: GalleryFilterId
  label: string
}
