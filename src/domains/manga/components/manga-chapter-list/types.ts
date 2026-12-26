/**
 * Types of the chapter list.
 *
 * @module domains/manga/components/manga-chapter-list/types
 */

/** A chapter as the list shows it: stored, or known only from the catalog. */
export interface ListedChapter {
  /** Stored id, or `n12` for a catalog chapter. */
  id: number | string
  number: number
  title: string | null
  pageCount: number | null
  volume?: number | null
  /** `YYYY-MM-DD` from the metadata catalog. */
  publishedAt?: string | null
  /** `/media` URL of the volume (or manga) cover. */
  thumbnailUrl?: string
}

/** Facts every row's add-to-queue request shares. */
export interface QueueFacts {
  title: string
  language: string
  artworkUrl?: string
  mangaType?: string
}
