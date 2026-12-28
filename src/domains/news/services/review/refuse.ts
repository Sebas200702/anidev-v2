/**
 * @module domains/news/services/review/refuse
 */
import type { ReviewRefusal, ReviewResult } from './types'

const MESSAGES: Record<ReviewRefusal, string> = {
  'not-found': 'That article does not exist.',
  stale:
    'Someone else changed this draft. Your text is still on this page: copy ' +
    'what you need, then reload.',
  status: 'That action does not apply to this article now. Reload the page.',
  'confirm-warnings': 'This draft still has warnings.',
  'confirm-alerts': 'This article has open alerts.',
  'confirm-overwrite': 'A person edited this text. Rewriting replaces it.',
  entry: 'That catalog entry is not one of this story.',
  artwork: 'That image does not belong to the linked entry.',
  language: 'Only English articles can be published.',
  adult: 'A story about an adult entry cannot be published.',
  empty: 'An article needs a headline and at least one paragraph.',
  'not-written': 'No draft was written.',
}

export const refuse = (
  reason: ReviewRefusal,
  extra: {
    warnings?: number
    message?: string
    alerts?: string[]
    digest?: string
  } = {}
): ReviewResult => ({
  ok: false,
  reason,
  message: MESSAGES[reason],
  ...extra,
})
