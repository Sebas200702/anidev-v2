/**
 * Row types of the manga chapter repository.
 *
 * @module domains/manga/repositories/manga-chapter/types
 */

/** Chapters stored for one language. */
export interface MangaLanguageCount {
  language: string
  count: number
}

/** One provider of one chapter (a chapter has one row per provider). */
export interface MangaChapterSourceRow {
  id: number
  language: string
  /** Exact decimal as stored (`'10.50'`). */
  number: string
  title: string | null
  provider: string
  pageCount: number | null
  priority: number
}

/** A chapter with the providers able to serve its pages. */
export interface MangaChapterSources {
  id: number
  language: string
  /** Exact decimal as stored (`'10.50'`). */
  number: string
  sources: Array<{ provider: string; ref: string; priority: number }>
}
