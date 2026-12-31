/**
 * @module domains/news/services/composer/skip
 */
import type { StorySources } from './read-story'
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

/** Too little to tell. The log and the answer say what the reading lost. */
export const skipThin = (
  storyId: number,
  sources: StorySources | null,
  quotaExhausted = false
): ComposeResult => {
  sources?.ledger?.log(storyId)
  const dropped = sources?.ledger?.steps.find((step) => step.dropped)?.dropped
  return {
    ...skip(storyId, 'too-few-facts', quotaExhausted),
    ...(dropped && { dropped }),
  }
}
