/**
 * @module domains/news/utils/evidence/types
 */

export type Verdict = 'supported' | 'not supported' | 'unclear'

/** A page as it was read; its paragraphs stay in memory. */
export interface SeenPage {
  number: number
  url: string
  readAt: string
  hash: string
  paragraphs: string[]
}

/** What one reader answered in one request. */
export interface Heard {
  model: string
  answers: ReadonlyMap<string, { verdict: Verdict; places: string[] }>
}

export interface Evidence {
  pages: { url: string; readAt: string; hash: string }[]
  sentences: {
    hash: string
    readers: {
      model: string
      answer: Verdict
      places: { url: string; paragraph: number }[]
    }[]
  }[]
}
