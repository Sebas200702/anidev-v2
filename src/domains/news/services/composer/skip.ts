/**
 * @module domains/news/services/composer/skip
 */
import type { ComposeResult, ComposeSkipReason } from './types'

export const skip = (
  storyId: number,
  reason: ComposeSkipReason,
  quotaExhausted = false
): ComposeResult => ({
  status: 'skipped',
  storyId,
  reason,
  quotaExhausted,
})
