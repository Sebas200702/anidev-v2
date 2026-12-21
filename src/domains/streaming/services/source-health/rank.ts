/**
 * Health-aware ordering of playback sources.
 *
 * @module domains/streaming/services/source-health/rank
 */
import type { SourceFailureCounts } from '@streaming/cache/source-health'

interface RankableSource {
  id: string
  priority: number
}

/**
 * Orders sources by (has recent failures, priority, id).
 *
 * @remarks Failing sources move last but never disappear. When every source
 * failed there is no signal, so the input order is kept untouched.
 *
 * @param sources - Candidate sources
 * @param failureCounts - Recent failures per source id
 * @returns A new array; the input is not mutated
 */
export const rankSourcesByHealth = <T extends RankableSource>(
  sources: readonly T[],
  failureCounts: SourceFailureCounts
): T[] => {
  const hasFailed = (source: T) => (failureCounts.get(source.id) ?? 0) > 0
  if (sources.every(hasFailed)) return [...sources]
  return [...sources].sort(
    (a, b) =>
      Number(hasFailed(a)) - Number(hasFailed(b)) ||
      a.priority - b.priority ||
      a.id.localeCompare(b.id)
  )
}
