/**
 * @module domains/news/repositories/news-draft/types
 */
import type { NewsEntityType } from '@news/types'
import type { StoryMaterial } from '@news/utils/story-input'

export interface ExistingArticle {
  id: number
  status: 'draft' | 'published' | 'discarded'
  composedBy: 'model' | 'template' | 'person'
  approvedAt: string | null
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
  article: ExistingArticle | null
}

export interface SavedDraft {
  id: number
  slug: string
}
