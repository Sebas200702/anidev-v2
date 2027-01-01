/**
 * Types of the reading progress.
 *
 * @module domains/player/engines/manga/progress/types
 */

/** What the engine knows about the chapter besides the page. */
export interface MangaProgressMeta {
  pageCount: number
  /** Chapter number; `null` when the item did not carry one. */
  chapterNumber: number | null
  /** Cover of the chapter's volume; kept on this device only. */
  coverUrl?: string
}

/** One chapter's saved position, as kept locally and sent to the account. */
export interface MangaProgressRecord extends MangaProgressMeta {
  mangaId: number
  source: string
  chapterId: string
  /** 0-based index of the page the reading stopped on. */
  page: number
  /** Epoch milliseconds of the save. */
  updatedAt: number
}
