/**
 * Compares a sampled frame to the indexed frames of its episode.
 *
 * @module domains/search/components/scene-hash-lab/match-frames
 */
import { hammingDistance } from '@lib/image-hash/int64'
import type { IndexedFrame, SampleMatch } from './types'

/** Index of the first frame with `ptsMs >= from` (frames sorted by time). */
const lowerBound = (frames: IndexedFrame[], from: number): number => {
  let lo = 0
  let hi = frames.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (frames[mid].ptsMs < from) lo = mid + 1
    else hi = mid
  }
  return lo
}

/**
 * Min pHash, min dHash and min combined distance over the indexed frames
 * within `windowMs` of `ptsMs`.
 */
export const matchSample = (
  ptsMs: number,
  phash: bigint,
  dhash: bigint,
  frames: IndexedFrame[],
  windowMs = 1_000
): SampleMatch => {
  let minP: number | null = null
  let minD: number | null = null
  let minCombined: number | null = null
  for (let i = lowerBound(frames, ptsMs - windowMs); i < frames.length; i++) {
    const f = frames[i]
    if (f.ptsMs > ptsMs + windowMs) break
    const p = hammingDistance(phash, f.phash)
    const d = hammingDistance(dhash, f.dhash)
    minP = minP === null ? p : Math.min(minP, p)
    minD = minD === null ? d : Math.min(minD, d)
    minCombined = minCombined === null ? p + d : Math.min(minCombined, p + d)
  }
  return { ptsMs, minP, minD, minCombined }
}
