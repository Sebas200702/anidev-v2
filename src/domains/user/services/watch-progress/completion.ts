/**
 * Completion rule shared by every writer of watch progress.
 *
 * @module domains/user/services/watch-progress/completion
 */

interface CompletionInput {
  progressSeconds: number
  durationSeconds?: number | null
}

const DEFAULT_THRESHOLD = 0.9
const MIN_THRESHOLD = 0.7
const MAX_THRESHOLD = 1

const clampThreshold = (value: number | undefined): number =>
  value === undefined
    ? DEFAULT_THRESHOLD
    : Math.min(MAX_THRESHOLD, Math.max(MIN_THRESHOLD, value))

/** `true` once the position passes the (clamped) share of the duration. */
export const computeCompleted = (
  entry: CompletionInput,
  threshold: number | undefined
): boolean => {
  if (!entry.durationSeconds || entry.durationSeconds <= 0) return false
  return (
    entry.progressSeconds / entry.durationSeconds >= clampThreshold(threshold)
  )
}
