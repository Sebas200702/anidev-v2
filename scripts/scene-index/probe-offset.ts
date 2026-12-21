/**
 * Time-offset search of the scene probe comparison (S28 T41): which decoded
 * frame around the browser's timestamp is closest, and how that aggregates.
 *
 * @module scripts/scene-index/probe-offset
 */

/** Distance between the browser frame and the ffmpeg frame at an offset. */
export interface Candidate {
  /** ffmpeg frame time minus the browser's pts, ms. */
  offsetMs: number
  dist: number
}

export interface OffsetResult {
  offsetMs: number
  dist: number
  /** Distance of the candidate nearest to offset 0. */
  dist0: number
}

/** Minimum distance (ties go to the smaller |offset|); `null` without candidates. */
export const bestOffset = (
  cands: readonly Candidate[]
): OffsetResult | null => {
  let best: Candidate | null = null
  let zero: Candidate | null = null
  for (const c of cands) {
    const a = Math.abs(c.offsetMs)
    if (
      !best ||
      c.dist < best.dist ||
      (c.dist === best.dist && a < Math.abs(best.offsetMs))
    )
      best = c
    if (!zero || a < Math.abs(zero.offsetMs)) zero = c
  }
  return best && zero
    ? { offsetMs: best.offsetMs, dist: best.dist, dist0: zero.dist }
    : null
}

export interface OffsetSummary {
  n: number
  medianOffsetMs: number
  /** Best offset within 50 ms of zero (about one frame). */
  pctBestAtZero: number
  pctWithinAtZero: number
  pctWithinBest: number
  meanBest: number
  meanAtZero: number
}

const pct = (k: number, n: number) => (n ? Math.round((1000 * k) / n) / 10 : 0)

/** Aggregates per-frame results against the match threshold `maxDistance`. */
export const summarizeOffsets = (
  rows: readonly OffsetResult[],
  maxDistance: number
): OffsetSummary => {
  const n = rows.length
  const sorted = rows.map((r) => r.offsetMs).sort((a, b) => a - b)
  const mid = sorted.length >> 1
  let median = 0
  if (n > 0) {
    median =
      sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  }
  const count = (f: (r: OffsetResult) => boolean) => rows.filter(f).length
  const avg = (f: (r: OffsetResult) => number) =>
    n ? rows.reduce((s, r) => s + f(r), 0) / n : 0
  return {
    n,
    medianOffsetMs: median,
    pctBestAtZero: pct(
      count((r) => Math.abs(r.offsetMs) <= 50),
      n
    ),
    pctWithinAtZero: pct(
      count((r) => r.dist0 <= maxDistance),
      n
    ),
    pctWithinBest: pct(
      count((r) => r.dist <= maxDistance),
      n
    ),
    meanBest: avg((r) => r.dist),
    meanAtZero: avg((r) => r.dist0),
  }
}
