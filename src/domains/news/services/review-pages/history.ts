/**
 * The history of an article in the words of the page, and what was decided of
 * the ones the system would have published.
 *
 * @module domains/news/services/review-pages/history
 */
import {
  type EventKind,
  type HistoryRow,
  newsEventRepository,
} from '@news/repositories/news-event'
import { ageLabel } from '@news/utils/review-view'
import type { HistoryEntry } from './types'

const WHAT: Record<EventKind, string> = {
  written: 'Written',
  rewritten: 'Rewritten',
  read: 'Checked',
  edited: 'Edited',
  published: 'Published',
  unpublished: 'Unpublished',
  discarded: 'Discarded',
  restored: 'Restored',
}

const whoOf = ({ actor, actorId }: HistoryRow, viewerId: string) => {
  if (actor === 'system') return 'System'
  return actorId === viewerId ? 'You' : 'Editor'
}

export const loadHistory = async (
  articleId: number,
  viewerId: string
): Promise<HistoryEntry[]> =>
  (await newsEventRepository.history(articleId)).map((row) => ({
    what: WHAT[row.kind],
    who: whoOf(row, viewerId),
    age: ageLabel(row.at),
    at: new Date(row.at).toISOString(),
  }))

/** @returns `null` without a decision to sum */
export const decisionLine = async (): Promise<string | null> => {
  const { asIs, edited, discarded } = await newsEventRepository.decisions()
  const total = asIs + edited + discarded
  if (!total) return null
  return (
    `Would have published ${total} · you published ${asIs} as is, ` +
    `edited ${edited}, discarded ${discarded}`
  )
}
