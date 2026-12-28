/**
 * @module domains/news/cache/page-reading/types
 */

/** How often the pages of one story failed: no answer and no text is kept. */
export interface PageReading {
  /** Of the pages asked about: another text starts again. */
  hash: string
  failures: number
  /** No model is asked before this time, in ms. */
  until: number
  /** First answer "no quota" that has not been followed by a success, in ms. */
  quotaSince?: number
  /** Authors whose article could not be published. */
  tried?: string[]
  /** Runs whose readers, pages or pictures gave no answer. */
  unread?: number
  /** Runs in a row whose author gave none, while nobody reviews. */
  unanswered?: number
  /** Drafts too short to keep, while nobody reviews. */
  short?: number
}
