/**
 * Props contract of the manga media gallery.
 *
 * @module domains/manga/components/manga-media-gallery/types
 */
import type { MangaGallery } from '@manga/mappers/manga-gallery'

/** `[chapter id, volume]`: maps saved progress to a volume. */
export type ChapterVolume = [number, number]

/** Props of `MangaMediaGallery`. */
export interface MangaMediaGalleryProps {
  malId: number
  /** Manga title, for image labels. */
  title: string
  gallery: MangaGallery
  /** Volume of each stored chapter; without it only the first cover shows. */
  chapterVolumes?: ChapterVolume[]
}
