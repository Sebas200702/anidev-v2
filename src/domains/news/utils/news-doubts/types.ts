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
  /** Not a doubt: sentences that went before it was stored, and why. */
  | 'cut'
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
  | {
      status: 'read'
      findings: ReadingFinding[]
      /** Every sentence that stayed has an answer, and it is `supported`. */
      isWhole?: boolean
    }
  | { status: 'failed' | 'skipped' }

export interface Unsupported {
  quote: string
  kind?: string
  detail?: string
}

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
  /** The headline stands on a page, whether or not its claim was verified. */
  isTitleFound?: boolean
  reading: Reading
  /** A paragraph of a source spoke to a model and was left out. */
  isSuspicious?: boolean
  deceased?: string[]
  /** Sentences code cannot vouch for, each with what it knows. */
  unsupported?: Unsupported[]
  /** No source or link came since the story was read. */
  isStillShown: boolean
  /** Something unexpected failed while gathering the evidence. */
  hasFailed: boolean
  isAutoOn: boolean
  /**
   * Nobody reviews it: a story no entry is known for goes without one, and
   * without a picture; a dead person it does not name, or calls dead, is no
   * doubt.
   */
  isUnattended?: boolean
  /** Tells of a death, health or conduct, and nobody would review it. */
  sensitive?: string | null
  /** The catalog has nothing that could be its entry. */
  hasNoEntry?: boolean
  /** Automatic publications since midnight UTC. */
  publishedToday: number
}
