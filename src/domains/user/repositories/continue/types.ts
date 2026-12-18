/**
 * Row shapes the continue list reads from the account.
 *
 * @module domains/user/repositories/continue/types
 */

/** Latest unfinished episode of one anime. */
export interface ContinueAnimeRow {
  animeId: number
  title: string
  episodeId: number
  episodeNumber: number
  episodeTitle: string | null
  progressSeconds: number
  durationSeconds: number | null
  updatedAt: Date
}

/** Reading position of one manga that still has pages to read. */
export interface ContinueMangaRow {
  mangaId: number
  title: string
  source: string
  chapterId: string
  chapterNumber: number | null
  page: number
  pageCount: number
  updatedAt: Date
}
