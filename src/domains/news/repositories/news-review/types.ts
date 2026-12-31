/**
 * @module domains/news/repositories/news-review/types
 */
import type { Doubt } from '@news/utils/news-doubts'
import type {
  NewsBlock,
  NewsCheckFlag,
  NewsEntityType,
  NewsStoryType,
} from '@news/types'

export type ArticleStatus = 'draft' | 'published' | 'discarded'
export type Writer = 'model' | 'template' | 'person'

export interface ReviewArticle {
  id: number
  storyId: number
  type: NewsStoryType
  language: string
  status: ArticleStatus
  composedBy: Writer
  modelName: string | null
  slug: string
  title: string
  standfirst: string
  body: unknown
  checkFlags: NewsCheckFlag[]
  doubts: Doubt[]
  publishedAt: string | null
  approvedAt: string | null
  createdAt: string
  /** As PostgreSQL prints it: the version an edit is based on. */
  updatedAt: string
  /** Fingerprint of the doubts and flags, which change without a version. */
  marked?: string
}

export interface ReviewLink {
  type: NewsEntityType
  id: number
  confidence: number
  isMain: boolean
}

export interface ReviewSignal {
  sourceName: string
  url: string
  title: string
  facts: unknown
}

export interface ReviewWrite {
  id: number
  version: string
  /** The editor's text; a publish from the queue changes none. */
  values?: {
    title: string
    standfirst: string
    body: NewsBlock[]
    checkFlags: NewsCheckFlag[]
    doubts: Doubt[]
    composedBy: Writer
  }
  /** Set when the editor chose another entry, or none. */
  link?: { entry: { type: NewsEntityType; id: number } | null }
  /** Who saves. */
  editorId?: string
  /** `shown`: the sources and links the editor saw. */
  publish?: {
    approvedBy: string
    shown: string
    /** The doubts its alerts were computed from. */
    marked?: string
    /** What the history keeps of it. */
    details?: Record<string, unknown>
  }
}

export interface PublishedArticle {
  id: number
  slug: string
  title: string
  version: string
  publishedAt: string
  approvedVia: 'person' | 'system'
}
