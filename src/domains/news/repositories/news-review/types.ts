/**
 * @module domains/news/repositories/news-review/types
 */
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
  publishedAt: string | null
  approvedAt: string | null
  /** As PostgreSQL prints it: the version an edit is based on. */
  updatedAt: string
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
  values: {
    title: string
    standfirst: string
    body: NewsBlock[]
    checkFlags: NewsCheckFlag[]
    composedBy: Writer
  }
  /** Set when the editor chose another entry, or none. */
  link?: { entry: { type: NewsEntityType; id: number } | null }
  publish?: { approvedBy: string }
}

export interface QueueArticle {
  id: number
  status: ArticleStatus
  title: string
  type: NewsStoryType
  composedBy: Writer
  modelName: string | null
  warnings: number
  sources: string[]
  createdAt: string
}

export interface QueueStory {
  id: number
  type: NewsStoryType
  headline: string
  sources: string[]
  createdAt: string
}
