/**
 * Pure helpers for the false-positive analysis of the scene-index eval:
 * the operating threshold and what a negative query was answered with.
 *
 * @module lib/scene-fingerprint/negative-metrics
 */

/** What the top-1 answer of a negative query is, versus its related anime. */
export type NegativeOutcome = 'related' | 'other' | 'none'

/** `related` when the answer is one of the indexed anime the negative is tied to. */
export const negativeOutcome = (
  top1MalId: number | undefined,
  relatedTo: readonly number[]
): NegativeOutcome => {
  if (top1MalId === undefined) return 'none'
  return relatedTo.includes(top1MalId) ? 'related' : 'other'
}

/**
 * Distance that accepts `coverage` (0-1] of the correctly answered positives
 * (nearest rank); `null` when there are none.
 */
export const operatingThreshold = (
  correctDistances: readonly number[],
  coverage: number
): number | null => {
  if (correctDistances.length === 0) return null
  const s = [...correctDistances].sort((a, b) => a - b)
  return s[
    Math.min(s.length - 1, Math.max(0, Math.ceil(coverage * s.length) - 1))
  ]
}
