/**
 * @module domains/news/utils/news-doubts/types
 */
import type { NewsBlock, NewsCheckFlag, NewsStoryType } from '@news/types'
import type { MainClaim } from '@news/utils/story-input'

export type DoubtCode =
  | 'flag'
  | 'template'
  | 'type'
  | 'no-entry'
  | 'adult'
  | 'language'
  | 'empty'
  | 'no-artwork'
  | 'reading'
  | 'no-reading'
  | 'sources-changed'
  | 'error'
  | 'auto-off'
  | 'daily-limit'
  /** Of rows written before `unconfirmed` replaced it. */
  | 'headline'
  /** Nobody else gives the main claim, nor does our catalog. */
  | 'unconfirmed'
  | 'contact'
  /** A source page gave orders to a model. */
  | 'orders'
  /** A source says that somebody it names has died. */
  | 'deceased'
  /** A sentence that names nothing quoted from a source page. */
  | 'unsupported'
  | 'no-facts'
  | 'facts-changed'
  /** Not a doubt: what the facts were when the draft was written. */
  | 'read-from'

export interface Doubt {
  code: DoubtCode
  /** Of a check flag or of a finding of the second reading. */
  kind?: string
  /** Words of the article in doubt. */
  quote?: string
  detail?: string
}

export interface ReadingFinding {
  kind: 'date' | 'name' | 'claim'
  quote: string
  reason: string
}

export type Reading =
  | { status: 'read'; findings: ReadingFinding[] }
  | { status: 'failed' | 'skipped' }

export interface GateInput {
  draft: {
    title: string
    standfirst: string
    body: NewsBlock[]
    composedBy: 'model' | 'template' | 'person'
    checkFlags: NewsCheckFlag[]
  }
  type: NewsStoryType
  /** What the merged signals say happened. */
  events?: readonly string[]
  language: string
  /** A main catalog entry with confidence 0.9 or more. */
  hasSureMain: boolean
  /** The entries it could be about, when none was linked. */
  unclearEntry?: string
  isAdult: boolean
  /** The claim the story stands on. */
  main: Pick<MainClaim, 'isConfirmed' | 'why' | 'terms'>
  reading: Reading
  /** A paragraph of a source spoke to a model and was left out. */
  isSuspicious?: boolean
  deceased?: string[]
  /** Sentences that rest on no quoted claim. */
  unsupported?: string[]
  /** No source or link came since the story was read. */
  isStillShown: boolean
  /** Something unexpected failed while gathering the evidence. */
  hasFailed: boolean
  isAutoOn: boolean
  /** Automatic publications since midnight UTC. */
  publishedToday: number
}
