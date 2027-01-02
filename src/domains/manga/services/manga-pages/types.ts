/**
 * Types of the manga chapter pages payload.
 *
 * @module domains/manga/services/manga-pages/types
 */

/** One page as the reader consumes it. */
interface MangaPageItem {
  index: number
  /** Signed same-origin proxy URL; the provider URL never reaches the client. */
  url: string
}

/** Pages of one chapter; empty `pages` (and no `text`) means "nothing to read right now". */
export interface MangaPagesState {
  chapter: { id: number; number: number; language: string } | undefined
  /** Provider that served the pages; `null` when none did. */
  provider: string | null
  /** All providers available for this chapter, in preference order. */
  providers?: string[]
  /** Content format; omitted or `'images'` for visual chapters, `'text'` for novels. */
  format?: 'images' | 'text'
  pages: MangaPageItem[]
  /** Ordered prose paragraphs when `format === 'text'`. */
  text?: string[]
}
