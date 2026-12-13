/**
 * Types of the manga chapter pages payload.
 *
 * @module domains/manga/services/manga-pages/types
 */

/** One page as the reader consumes it. */
export interface MangaPageItem {
  index: number
  /** Signed same-origin proxy URL; the provider URL never reaches the client. */
  url: string
}

/** Pages of one chapter; empty `pages` means "nothing to read right now". */
export interface MangaPagesState {
  chapter: { id: number; number: number; language: string } | undefined
  /** Provider that served the pages; `null` when none did. */
  provider: string | null
  pages: MangaPageItem[]
}
