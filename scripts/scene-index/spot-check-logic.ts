/**
 * Pure parts of the S28 spot-check bench: which timestamps to check, which
 * HLS segments cover them, the match against stored frames and the report
 * aggregation.
 *
 * @module scripts/scene-index/spot-check-logic
 */
import { hammingDistance } from '@lib/image-hash'

export interface StoredFrame {
  ptsMs: number
  phash: bigint
  dhash: bigint
}

/** Stored frames within this many ms of the checked time are compared. */
export const MATCH_WINDOW_MS = 1000

/**
 * `k` distinct stored frame times (sorted), drawn without replacement from
 * the frames that are not tagged `op`/`ed`.
 */
export const pickTimestamps = (
  frames: readonly { ptsMs: number; segment: string | null }[],
  k: number,
  next: () => number
): number[] => {
  const pool = [
    ...new Set(frames.filter((f) => !f.segment).map((f) => f.ptsMs)),
  ]
  const out: number[] = []
  while (out.length < k && pool.length > 0)
    out.push(...pool.splice(Math.floor(next() * pool.length), 1))
  return out.sort((a, b) => a - b)
}

export interface CoveringSegment {
  index: number
  /** Segment start on the episode timeline, seconds. */
  start: number
  /** Seconds from the segment start, ascending. */
  offsets: number[]
}

/** Unique segments covering `timesMs`, each with the offsets to decode. */
export const coveringSegments = (
  pl: { segments: { dur: number }[] },
  timesMs: readonly number[]
): CoveringSegment[] => {
  const byIndex = new Map<number, CoveringSegment>()
  for (const t of [...timesMs].sort((a, b) => a - b)) {
    let start = 0
    let index = 0
    for (const [i, s] of pl.segments.entries()) {
      index = i
      if (t / 1000 < start + s.dur || i === pl.segments.length - 1) break
      start += s.dur
    }
    const seg = byIndex.get(index) ?? { index, start, offsets: [] }
    seg.offsets.push(Math.round((t / 1000 - start) * 1000) / 1000)
    byIndex.set(index, seg)
  }
  return [...byIndex.values()].sort((a, b) => a.index - b.index)
}

/** Minimum combined pHash+dHash distance to a stored frame within the window. */
export const nearestMatch = (
  q: { phash: bigint; dhash: bigint },
  stored: readonly StoredFrame[],
  tMs: number,
  windowMs = MATCH_WINDOW_MS
): { dist: number; ptsMs: number } | null => {
  let best: { dist: number; ptsMs: number } | null = null
  for (const f of stored) {
    if (Math.abs(f.ptsMs - tMs) > windowMs) continue
    const dist =
      hammingDistance(q.phash, f.phash) + hammingDistance(q.dhash, f.dhash)
    if (!best || dist < best.dist) best = { dist, ptsMs: f.ptsMs }
  }
  return best
}
