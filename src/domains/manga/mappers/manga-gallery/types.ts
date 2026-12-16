/**
 * Types of the manga gallery mapper.
 *
 * @module domains/manga/mappers/manga-gallery/types
 */

/** Cover of one collected volume. */
export interface MangaVolumeCover {
  volume: number
  url: string
}

/** Images of the manga page's Media tab. */
export interface MangaGallery {
  /** Ascending by volume. */
  covers: MangaVolumeCover[]
  /** The largest banner; absent when none is stored. */
  bannerUrl?: string
}
