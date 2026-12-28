/**
 * @module domains/news/services/review-pages/alerts/types
 */
import type { NewsCheckFlag, NewsStoryType } from '@news/types'
import type { Doubt } from '@news/utils/news-doubts'
import type { Field } from '@news/utils/review-doubts'
import type { FactRow } from '@news/utils/review-view'

export interface AlertLine {
  label: string
  detail?: string
  /** The words in doubt, each told once. */
  words: string[]
}

export interface Alert {
  isBlocking: boolean
  /** Absent for a doubt about the whole article. */
  sentence?: string
  lines: AlertLine[]
  /** What the sources reported about the sentence. */
  facts?: FactRow[]
}

export interface Alerts {
  byField: Map<string, Alert[]>
  whole: Alert[]
  blocking: number
  details: number
  /** Sentences to underline that have their alert elsewhere. */
  marks: Map<string, string[]>
  /** Why it waits, with nothing to check. */
  notes: string[]
}

export interface AlertsInput {
  doubts: Doubt[]
  fields: Field[]
  facts: FactRow[]
  /** The stored check flags: they say the block each word is in. */
  flags: NewsCheckFlag[]
  warnings: number
  /** Whether the story offers any catalog entry to pick. */
  hasEntries: boolean
  type: NewsStoryType
}
