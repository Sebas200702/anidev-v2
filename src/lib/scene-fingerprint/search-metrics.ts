/**
 * Pure metrics of the scene-index evaluation: per-query scoring, percentiles
 * and acceptance-threshold sweeps.
 *
 * @module lib/scene-fingerprint/search-metrics
 */

export interface Truth {
  malId: number
  episode: number
  /** Absolute seconds inside the episode. */
  t: number
}

export interface RankedMatch {
  malId: number
  episode: number
  tSec: number
}

export interface QueryScore {
  anime: boolean
  episode: boolean
  time: boolean
  recall10: boolean
}

/** Nearest-rank percentile (`p` in 0-100) of unsorted values; 0 if empty. */
export const percentile = (values: readonly number[], p: number): number => {
  if (values.length === 0) return 0
  const s = [...values].sort((a, b) => a - b)
  return s[
    Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1))
  ]
}

/** Scores a ranked result list (best first) against the query's truth. */
export const scoreQuery = (
  ranked: readonly RankedMatch[],
  truth: Truth,
  toleranceSec = 5
): QueryScore => {
  const top = ranked[0]
  const sameEpisode =
    !!top && top.malId === truth.malId && top.episode === truth.episode
  return {
    anime: !!top && top.malId === truth.malId,
    episode: sameEpisode,
    time: sameEpisode && Math.abs(top.tSec - truth.t) <= toleranceSec,
    recall10: ranked.slice(0, 10).some((m) => m.malId === truth.malId),
  }
}

/** Top-1 of a positive query: its distance and whether the anime is right. */
export interface Scored {
  distance: number
  correct: boolean
}

export interface SweepPoint {
  /** A query is accepted when its top-1 distance is <= threshold. */
  threshold: number
  accepted: number
  /** Accepted positives whose top-1 anime is right. */
  correct: number
  /** `correct` over all positives. */
  coverage: number
  /** `correct` over `accepted`; null when nothing was accepted. */
  precision: number | null
  /** Negatives accepted. */
  fp: number
  /** `fp` over all negatives; null without negatives. */
  fpRate: number | null
}

const evaluateAt = (
  pos: readonly Scored[],
  neg: readonly number[],
  threshold: number
): SweepPoint => {
  const acc = pos.filter((p) => p.distance <= threshold)
  const correct = acc.filter((p) => p.correct).length
  const fp = neg.filter((d) => d <= threshold).length
  return {
    threshold,
    accepted: acc.length,
    correct,
    coverage: pos.length ? correct / pos.length : 0,
    precision: acc.length ? correct / acc.length : null,
    fp,
    fpRate: neg.length ? fp / neg.length : null,
  }
}

const candidates = (pos: readonly Scored[], neg: readonly number[]): number[] =>
  [...new Set([...pos.map((p) => p.distance), ...neg])].sort((a, b) => a - b)

/** Up to `steps` thresholds spread by rank over the observed distances. */
export const sweepThresholds = (
  pos: readonly Scored[],
  neg: readonly number[],
  steps = 25
): SweepPoint[] => {
  const c = candidates(pos, neg)
  const picked = new Set<number>()
  const n = Math.min(steps, c.length)
  for (let i = 0; i < n; i++)
    picked.add(c[Math.round((i * (c.length - 1)) / Math.max(1, n - 1))])
  return [...picked].sort((a, b) => a - b).map((t) => evaluateAt(pos, neg, t))
}

/**
 * Loosest threshold that accepts no negative (largest observed distance
 * below the lowest negative); null without negatives.
 */
export const zeroFpPoint = (
  pos: readonly Scored[],
  neg: readonly number[]
): SweepPoint | null => {
  if (neg.length === 0) return null
  const minNeg = Math.min(...neg)
  const below = candidates(pos, []).filter((d) => d < minNeg)
  return evaluateAt(pos, neg, below.length ? below[below.length - 1] : -1)
}
