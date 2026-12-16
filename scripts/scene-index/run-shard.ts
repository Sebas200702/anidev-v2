/**
 * Shard selection for parallel `run.ts` processes.
 *
 * @module scripts/scene-index/run-shard
 */
import { DATA_DIR, SHARD } from './config'
import { budget } from './hls'
import type { EpisodeSidecar } from './types'

/**
 * Keeps the tasks whose stable index in the full task list satisfies
 * `index % n === k`. The index never depends on what is already indexed,
 * so shards stay disjoint across restarts.
 */
export const selectShard = <T>(
  tasks: readonly T[],
  shard: { k: number; n: number }
): T[] => tasks.filter((_, i) => i % shard.n === shard.k)

/** End-of-run JSON report printed by `run.ts` (one per shard process). */
export const runSummary = (r: {
  results: EpisodeSidecar[]
  tasks: number
  budgetReached: boolean
  startedAt: number
  failures: string[]
}): string => {
  const sum = (f: (s: EpisodeSidecar) => number) =>
    r.results.reduce((a, s) => a + f(s), 0)
  return JSON.stringify(
    {
      dataDir: DATA_DIR,
      shard: `${SHARD.k}/${SHARD.n}`,
      tasks: r.tasks,
      indexedNow: r.results.length,
      framesDecoded: sum((s) => s.framesDecoded),
      framesKept: sum((s) => s.framesKept),
      indexBytes: sum((s) => s.bytes),
      downloadedMB: Number((budget.usedBytes / 1048576).toFixed(1)),
      budgetReached: r.budgetReached,
      wallSec: Math.round((Date.now() - r.startedAt) / 1000),
      failures: r.failures,
    },
    null,
    2
  )
}
