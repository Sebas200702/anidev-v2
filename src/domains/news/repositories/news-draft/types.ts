/**
 * @module domains/news/repositories/news-draft/types
 */
import type { NewsDraft, NewsEntityType } from '@news/types'
import type { Doubt, GateInput } from '@news/utils/news-doubts'
import type { StoryMaterial } from '@news/utils/story-input'

export interface FactsMark {
  detail: string
  kind: string
}

export interface ExistingArticle {
  id: number
  status: 'draft' | 'published' | 'discarded'
  composedBy: 'model' | 'template' | 'person'
  approvedAt: string | null
  /** Holds no article yet: the facts were not enough. */
  isPlaceholder?: boolean
  /** A person saved it, moved it or asked for a rewrite. */
  isTouched?: boolean
  /** Already marked as told from other facts than today's. */
  isStale?: boolean
  /** The facts it was written from: of the rows, and of what they report. */
  mark?: FactsMark | null
  /** As PostgreSQL prints it, to detect a change while writing. */
  updatedAt: string
}

export interface StoryLink {
  type: NewsEntityType
  id: number
  confidence: number
  isMain: boolean
}

export interface StoryRecord {
  id: number
  type: StoryMaterial['type']
  signals: StoryMaterial['signals']
  /** Visible links only: adult and missing entries are left out. */
  links: StoryLink[]
  /** Fingerprint of the sources and links, taken before reading them. */
  shown: string
  /** When its newest source told it, in ms. */
  newsAtMs?: number | null
  /** Fingerprint of the signals' facts. */
  facts: string
  article: ExistingArticle | null
}

export interface SavedDraft {
  id: number
  slug: string
  isPublished: boolean
  /** Given up by the system: nobody has to look at it. */
  isDiscarded?: boolean
}

/** A held draft to be judged again, as stored. */
export interface DueDraft {
  id: number
  storyId: number
  slug: string
  /** Fingerprint of today's facts, the ones it was written from. */
  facts: string
  /** Of the sources and links it was written from, as stored with it. */
  shown: string
  updatedAt: string
  createdMs: number
  draft: NewsDraft
}

/** What only the storing transaction knows. */
export type Evidence = Pick<
  GateInput,
  'hasSureMain' | 'isAdult' | 'isStillShown' | 'publishedToday'
>

export type Decide = (evidence: Evidence) => Doubt[]

export interface GateOptions {
  canPublish: boolean
  /** The run nobody asked for: it writes over no person's work. */
  isAutomatic?: boolean
  /** Whether these doubts end it: stored as discarded. */
  isFinal?: (doubts: Doubt[]) => boolean
  mark?: FactsMark
  /** Stored beside the doubts, and hold nothing. */
  notes?: Doubt[]
  shown: string
}
