/**
 * @module domains/news/utils/story-input/types
 */
import type { NewsWriterInput } from '@ai/agents'
import type { NewsEntityType } from '@news/types'

export interface StorySignal {
  sourceName: string
  /** The source's headline: never to be copied. */
  title: string
  /** `news_signal.facts` as stored, not yet trusted. */
  facts: unknown
}

export interface StoryEntry {
  type: NewsEntityType
  id: number
  confidence: number
  isMain: boolean
  /** The catalog tool's answer; `null` when it hides or lacks the entry. */
  data: Record<string, unknown> | null
}

export interface StoryMaterial {
  type: NewsWriterInput['storyType']
  signals: StorySignal[]
  entries: StoryEntry[]
}

/** Facts of the sources, equal ones merged. */
export interface ReportedFacts {
  /** `2027-01-15`, `2027-01`, `2027-winter` or `2027`. */
  dates: string[]
  cast: string[]
  staff: string[]
  titles: string[]
  trailerId: string | null
  conflicts: string[]
}

export interface StoryInput extends ReportedFacts {
  input: NewsWriterInput
  /** The fact that holds a source's headline: it supports nothing alone. */
  headlineFactId: string | null
  /** What the story is about, for the plain template. */
  subject: string | null
  /** Main link is an anime, so the page can show its songs. */
  hasMainAnime: boolean
}
