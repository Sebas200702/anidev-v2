/**
 * Row types of the manga gallery repository.
 *
 * @module domains/manga/repositories/manga-gallery/types
 */

/** What can be shown in the gallery of one work. */
export interface MangaGalleryRows {
  /** Volumes with a stored cover, as exact decimals, ascending. */
  volumes: string[]
  hasBanner: boolean
}
