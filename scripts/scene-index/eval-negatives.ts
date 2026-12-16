/**
 * False-positive analysis of the negatives, split into random anime and hard
 * (same-franchise) ones, at the config's operating threshold.
 *
 * @module scripts/scene-index/eval-negatives
 */
import { negativeOutcome } from '@lib/scene-fingerprint'

/** Top-1 of one negative query. */
export interface NegativeTop {
  distance: number
  top1MalId: number | undefined
  hard: boolean
  relatedTo: number[]
}

export interface NegativeStats {
  n: number
  top1Min: number | null
  /** Accepted at the operating threshold (false positives). */
  fp: number
  fpRate: number | null
  /** Top-1 answer was an indexed anime the negative is tied to (any distance). */
  relatedAnswer: number
  /** ...and it was also accepted. */
  relatedAccepted: number
}

export interface NegativeSplit {
  random: NegativeStats
  hard: NegativeStats
}

const stats = (
  rows: NegativeTop[],
  threshold: number | null
): NegativeStats => {
  const accepted = (r: NegativeTop) =>
    threshold !== null && r.distance <= threshold
  const related = rows.filter(
    (r) => negativeOutcome(r.top1MalId, r.relatedTo) === 'related'
  )
  const fp = rows.filter(accepted).length
  return {
    n: rows.length,
    top1Min: rows.length ? Math.min(...rows.map((r) => r.distance)) : null,
    fp,
    fpRate: rows.length ? fp / rows.length : null,
    relatedAnswer: related.length,
    relatedAccepted: related.filter(accepted).length,
  }
}

export const splitNegatives = (
  rows: NegativeTop[],
  threshold: number | null
): NegativeSplit => ({
  random: stats(
    rows.filter((r) => !r.hard),
    threshold
  ),
  hard: stats(
    rows.filter((r) => r.hard),
    threshold
  ),
})
