/**
 * @module domains/news/services/review-pages/types
 */
import type { PixelSceneName } from '@components/pixel-scene/types'
import type { loadSelected } from './selected'

export type ReviewTab = 'waiting' | 'published'

export interface ReviewRow {
  id: number
  title: string
  thumb: string | null
  /** Drawn when there is no picture. */
  scene: PixelSceneName
  /** Why it waits, or who published it. */
  reason: string
  age: string
  /** 0 when it can be published as it is; the queue starts with those. */
  urgency: 0 | 1 | 2
  /** The title is a source's own headline, never part of the article. */
  sourceName?: string
}

export type SelectedArticle = NonNullable<
  Awaited<ReturnType<typeof loadSelected>>
>

export interface HistoryEntry {
  what: string
  /** `You`, `Editor` or `System`. */
  who: string
  age: string
  at: string
}

export interface ReviewPage {
  tab: ReviewTab
  counts: Record<ReviewTab, number>
  rows: ReviewRow[]
  /** Stories without facts: apart, closed, not counted as waiting. */
  thin: ReviewRow[]
  selected: SelectedArticle | null
  /** The URL names the article: a phone shows it instead of the list. */
  isChosen: boolean
  /** Of the selected article. */
  history: HistoryEntry[]
  /** Verdicts against decisions; `null` without any. */
  stats: string | null
}
