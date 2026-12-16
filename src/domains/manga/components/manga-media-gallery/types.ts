/**
 * Props contract of the manga media gallery.
 *
 * @module domains/manga/components/manga-media-gallery/types
 */
import type { MangaGallery } from '@manga/mappers/manga-gallery'

/** Props of `MangaMediaGallery`. */
export interface MangaMediaGalleryProps {
  /** Manga title, for image labels. */
  title: string
  gallery: MangaGallery
}
