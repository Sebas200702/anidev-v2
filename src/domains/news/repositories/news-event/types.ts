/**
 * @module domains/news/repositories/news-event/types
 */
import type { newsArticleEvent } from '@db/schemas/news-article-event'

export type EventKind = (typeof newsArticleEvent.$inferSelect)['kind']

export interface NewEvent {
  articleId: number
  kind: EventKind
  /** A person; without one, the system. */
  editorId?: string | null
  isPerson?: boolean
  /** The text of the article is kept with the event. */
  hasText?: boolean
  details?: Record<string, unknown>
}

export interface HistoryRow {
  kind: EventKind
  actor: 'system' | 'person'
  actorId: string | null
  at: string
}

/** Of the articles the system would have published, what a person did. */
export interface DecisionCounts {
  asIs: number
  edited: number
  discarded: number
}
