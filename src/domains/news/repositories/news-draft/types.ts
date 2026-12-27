/**
 * @module domains/news/repositories/news-draft/types
 */
import type { NewsEntityType } from '@news/types'
import type { Doubt, GateInput } from '@news/utils/news-doubts'
import type { StoryMaterial } from '@news/utils/story-input'

export interface ExistingArticle {
  id: number
  status: 'draft' | 'published' | 'discarded'
  composedBy: 'model' | 'template' | 'person'
  approvedAt: string | null
  /** Holds no article yet: the facts were not enough. */
  isPlaceholder?: boolean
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
  article: ExistingArticle | null
}

export interface SavedDraft {
  id: number
  slug: string
  isPublished: boolean
}

/** What only the storing transaction knows. */
export type Evidence = Pick<
  GateInput,
  'hasSureMain' | 'isAdult' | 'isStillShown' | 'publishedToday'
>

export type Decide = (evidence: Evidence) => Doubt[]

export interface GateOptions {
  canPublish: boolean
  shown: string
}
