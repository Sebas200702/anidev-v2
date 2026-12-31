/**
 * @module domains/news/repositories/news-draft/types
 */
import type { Evidence as Reading } from '@news/utils/evidence'
import type { NewsCheckFlag, NewsDraft, NewsEntityType } from '@news/types'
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
  /** Fingerprint of the signals' facts. */
  facts: string
  article: ExistingArticle | null
}

export interface SavedDraft {
  id: number
  slug: string
  isPublished: boolean
}

/** A held draft to be judged again, as stored. */
export interface DueDraft {
  id: number
  storyId: number
  slug: string
  /** Fingerprint of today's facts. */
  facts: string
  /** Why it waits, as stored, with the mark of what it was written from. */
  doubts: (Doubt & { shown?: string })[]
  updatedAt: string
  /** Of the draft, or of its last change. */
  createdMs: number
  draft: NewsDraft
  /** As the model wrote it: only such a draft may publish. */
  isUntouched?: boolean
  /** Who the text is of now. */
  writer?: 'model' | 'person'
  /** Fingerprint of its doubts and flags. */
  marked?: string
}

/** What only the storing transaction knows. */
export type Evidence = Pick<
  GateInput,
  'hasSureMain' | 'isAdult' | 'isStillShown' | 'publishedToday'
>

export type Decide = (evidence: Evidence) => Doubt[]

export interface GateOptions {
  canPublish: boolean
  /** Those still open, when the text stays and they do not. */
  checkFlags?: NewsCheckFlag[]
  mark?: FactsMark
  /** Stored beside the doubts, and hold nothing. */
  notes?: Doubt[]
  shown: string
  /** The gate's decision as if the switch were on; recorded, never applied. */
  dry?: Decide
  /** What the history keeps of this storing. */
  record?: {
    /** Of the person who asked for a rewrite. */
    editorId?: string
    models?: Record<string, unknown>
    evidence?: Reading
  }
}
