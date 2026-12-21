/**
 * Pure decisions of the crowd verifier (S29): which frames are checked, how a
 * decoded frame matches the claimed ones, accept/reject, retry/drop.
 *
 * @module scripts/scene-index/crowd-logic
 */
import { parseSourceRef } from '@/domains/streaming/source-ref'
import type {
  ClaimedFrame,
  CrowdEntry,
  DecodedFrame,
  Verdict,
  VerifyOptions,
} from './crowd-types'
import { nearestMatch, pickTimestamps } from './spot-check-logic'

/** Times the verifier fails on a batch before dropping it (1 retry). */
export const MAX_ATTEMPTS = 2

/** Provider of a source id (`46.sun.sub` -> `sun`), `null` when malformed. */
export const sourceProvider = (sourceId: string): string | null =>
  parseSourceRef(sourceId)?.provider ?? null

/** `source` column value of an accepted crowd frame. */
export const crowdSource = (sourceId: string): string | null => {
  const provider = sourceProvider(sourceId)
  return provider ? `crowd:${provider}` : null
}

export const toClaimed = (
  frames: readonly { t: number; p: string; d: string }[]
): ClaimedFrame[] =>
  frames.map((f) => ({
    ptsMs: f.t,
    phash: BigInt(`0x${f.p}`),
    dhash: BigInt(`0x${f.d}`),
  }))

/** `k` distinct random claimed times of the batch (sorted). */
export const pickFrameTimes = (
  frames: readonly { t: number }[],
  k: number,
  next: () => number
): number[] =>
  pickTimestamps(
    frames.map((f) => ({ ptsMs: f.t, segment: null })),
    Math.min(k, frames.length),
    next
  )

/**
 * Per decoded frame: minimum combined Hamming distance to a claimed frame
 * within the +-1 s window, `null` when none is that close.
 */
export const distances = (
  decoded: readonly DecodedFrame[],
  claimed: readonly ClaimedFrame[]
): (number | null)[] =>
  decoded.map((d) => nearestMatch(d, claimed, d.tMs)?.dist ?? null)

/**
 * Accepts when at least `minMatch` (capped at the frames checked) distances
 * are within `maxDistance`.
 */
export const decide = (
  dists: readonly (number | null)[],
  opts: Pick<VerifyOptions, 'minMatch'>,
  maxDistance: number
): Verdict => {
  const matches = dists.filter((d) => d !== null && d <= maxDistance).length
  const required = Math.min(opts.minMatch, dists.length)
  return {
    outcome: required > 0 && matches >= required ? 'accept' : 'reject',
    matches,
    checked: dists.length,
    required,
  }
}

/** What to do with a batch the verifier itself failed on (never flags). */
export const afterFailure = (entry: CrowdEntry): 'retry' | 'drop' =>
  entry.attempts + 1 < MAX_ATTEMPTS ? 'retry' : 'drop'
