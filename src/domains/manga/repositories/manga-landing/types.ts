/**
 * Rows of the manga landing queries.
 *
 * @module domains/manga/repositories/manga-landing/types
 */

export interface ReadableRow {
  malId: number
  title: string
  chapters: number
  languages: string[]
}

export interface ShelfRow {
  malId: number
  title: string
  chapterId: number
  /** `numeric` column, so the driver returns text. */
  chapterNumber: string
}

export interface GroupRow {
  name: string
  count: number
  coverIds: number[] | null
}

export interface RankedRow {
  malId: number
  title: string
  type: string
  status: string | null
  year: number | null
  chapters: number | null
  volumes: number | null
  score: number | null
}

export interface PairRow {
  mangaId: number
  mangaTitle: string
  animeId: number
  animeTitle: string
}

export interface MagazineRow {
  malId: number
  name: string
  count: number
}

export interface ChapterNumberRow {
  malId: number
  date: string
  /** `numeric` column, so the driver returns text. */
  number: string
}
