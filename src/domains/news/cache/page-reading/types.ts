/**
 * @module domains/news/cache/page-reading/types
 */
import type { QuotedClaim } from '@ai/agents'

/** A claim with the place of its quote: no sentence of a page is stored. */
export type PlacedClaim = Omit<QuotedClaim, 'quote'> & {
  /** Where the quote starts and ends in its paragraph. */
  at: [number, number]
}

/** What the models gave for the pages of one story, and how often they failed. */
export interface PageReading {
  /** Of the pages read: another text is another reading. */
  hash: string
  provider: string
  /** `null` until the first reading answers. */
  claims: PlacedClaim[] | null
  /** The first line was a claim. */
  hasMain: boolean
  /** The second question: `undefined` until it answers, `null` for no claim. */
  again?: PlacedClaim | null
  failures: number
  /** No model is asked before this time, in ms. */
  until: number
}
