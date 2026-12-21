/**
 * Per-shard progress line with ETA for long `run.ts` runs.
 *
 * @module scripts/scene-index/run-progress
 */
import { SHARD } from './config'

export interface Progress {
  /** Marks one task finished; `worked` = real work (not a resumed `[have]`). */
  tick: (worked: boolean) => void
}

const fmt = (ms: number): string => {
  const m = Math.round(ms / 60000)
  return m >= 60
    ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`
    : `${m}m`
}

/** Progress counter for `total` tasks of this shard. */
export const progress = (total: number, startedAt: number): Progress => {
  let done = 0
  let worked = 0
  return {
    tick: (didWork) => {
      done++
      if (didWork) worked++
      const left = total - done
      const eta =
        worked > 0 ? fmt(((Date.now() - startedAt) / worked) * left) : '?'
      console.error(
        `[progress] shard ${SHARD.k}/${SHARD.n} ${done}/${total} (${worked} indexed now) elapsed ${fmt(Date.now() - startedAt)} eta ${eta}`
      )
    },
  }
}
