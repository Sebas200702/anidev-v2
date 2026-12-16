/**
 * Row types of the manga metadata catalog repository.
 *
 * @module domains/manga/repositories/manga-catalog/types
 */

/** One catalog chapter (`manga_chapter_info`), language independent. */
export interface MangaCatalogChapterRow {
  /** Exact decimal as stored (`'10.50'`). */
  number: string
  volume: string | null
  title: string | null
  titleNative: string | null
  /** `YYYY-MM-DD`. */
  publishedAt: string | null
  publishedOfficial: boolean
}

/** A collected volume that has a cover (`manga_volume_info`). */
export interface MangaVolumeCoverRow {
  /** Exact decimal as stored (`'3.00'`). */
  volume: string
  coverUrl: string
}

/** Publication facts of a work (`manga_publication_info`). */
export interface MangaPublicationRow {
  latestChapter: string | null
  latestChapterAt: string | null
  finalVolume: number | null
  totalChapters: number | null
  licensed: boolean | null
  scanlationCompleted: boolean | null
  animeStart: string | null
  animeEnd: string | null
  publishers: Array<{ name: string; type: string }>
  magazines: string[]
}
