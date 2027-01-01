/**
 * Contract between the manga engine and any source of chapters and pages.
 *
 * @module domains/player/manga-sources/types
 * @remarks
 * Sources never throw: a failure or a chapter with nothing to read resolves to
 * an empty list, so the reader degrades without any error UI. Page URLs are
 * resolved when a chapter is activated and are never stored in the queue.
 */

/** Identifies one chapter in one reading language. */
export interface ChapterRef {
  mangaId: string
  chapterId: string
  language: string
}

/** A chapter as listed by a source. */
export interface MangaChapterInfo {
  chapterId: string
  /** Chapter number, decimals allowed (`10.5`). */
  number: number
  language: string
  title: string | null
  pageCount: number | null
  /** Volume that collects it; `null` when in none, absent when unknown. */
  volume?: number | null
}

/** One page of a chapter, ready to render as an image. */
export interface MangaPage {
  index: number
  url: string
  width?: number
  height?: number
}

/** Abstract source of manga chapters; the reader never knows the backend. */
export interface MangaSource {
  readonly id: string
  /** Languages with at least one readable chapter. */
  listLanguages(mangaId: string): Promise<string[]>
  /** Chapters of one language, ordered by number. */
  listChapters(mangaId: string, language: string): Promise<MangaChapterInfo[]>
  /**
   * `listChapters` plus the chapters the language has no source for, under a
   * numbered id (`n12`): what a reader walks, so nothing is skipped silently.
   */
  listReadingOrder?(
    mangaId: string,
    language: string
  ): Promise<MangaChapterInfo[]>
  /**
   * Resolves the pages of a chapter now; `[]` when nothing is readable. An
   * aborted `signal` cancels the request (the result is then dropped).
   */
  getPages(ref: ChapterRef, signal?: AbortSignal): Promise<MangaPage[]>
  /**
   * Stored chapter the pages of `ref` came from, once they were loaded: the
   * one behind a numbered id (`n12`), always in its real language.
   */
  getStoredRef?(ref: ChapterRef): ChapterRef | undefined
}
