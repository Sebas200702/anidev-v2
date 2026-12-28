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
}
