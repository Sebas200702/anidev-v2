/**
 * Correlation of two cue lists over the shifts between them.
 *
 * @module domains/player/engines/episode/cue-align/correlate
 * @remarks
 * Each cue start is a Gaussian pulse (sigma 0.15 s) and the score of a shift
 * is the Pearson correlation of the two pulse trains. Instead of building the
 * signals, every pair of starts adds its own overlap to a histogram of shifts:
 * a few hundred cues cost a few milliseconds on a phone.
 */

export const MAX_SHIFT = 150
const SIGMA = 0.15
const BIN = 0.02
/** Overlap of two pulses `d` apart: `exp(-d² / 4σ²)`. */
const SPREAD = 4 * SIGMA * SIGMA
const REACH = Math.ceil((4 * SIGMA) / BIN)
/** The overlap by bin distance, computed once: pairs are rounded to a bin. */
const KERNEL = Float64Array.from({ length: 2 * REACH + 1 }, (_, index) =>
  Math.exp(-(((index - REACH) * BIN) ** 2) / SPREAD)
)
/** Peaks closer than this to the best one are the same peak. */
const SAME_PEAK = 2
/**
 * Mean of a pulse train per cue, relative to its energy, over 1700 s; the
 * scores the thresholds were measured on subtract it.
 */
const MEAN_WEIGHT = (SIGMA * 2 * Math.PI) / (Math.sqrt(Math.PI) * 1700)

/** The shifts searched: `center` plus or minus `radius` seconds. */
export interface Search {
  center?: number
  radius?: number
}

export interface Peak {
  shift: number
  score: number
  /** Best score over the next one, two seconds or more away. */
  ratio: number
}

/** Adds the overlap of every pair of starts to the histogram of shifts. */
const histogramOf = (
  reference: readonly number[],
  candidate: readonly number[],
  lowest: number,
  size: number
): Float64Array => {
  const bins = new Float64Array(size)
  const highest = lowest + size * BIN
  let first = 0
  // Both lists are sorted, so the first pair in range only moves forward.
  for (const at of reference) {
    while (first < candidate.length && at - candidate[first] > highest) first++
    for (let i = first; i < candidate.length; i++) {
      const shift = at - candidate[i]
      if (shift < lowest) break
      const origin = Math.round((shift - lowest) / BIN) - REACH
      const to = Math.min(KERNEL.length, size - origin)
      for (let k = Math.max(0, -origin); k < to; k++)
        bins[origin + k] += KERNEL[k]
    }
  }
  return bins
}

/** Highest bin, leaving out those within `skip` bins of `around`. */
const highestBin = (
  bins: Float64Array,
  around = Number.NEGATIVE_INFINITY,
  skip = 0
): number => {
  let best = -1
  for (let bin = 0; bin < bins.length; bin++)
    if (Math.abs(bin - around) > skip && (best < 0 || bins[bin] > bins[best]))
      best = bin
  return best
}

/**
 * The shift that lines the most cues up.
 *
 * @param reference - Sorted cue starts of the reference cut
 * @param candidate - Sorted cue starts of the cut to move
 * @param candidateCount - Cues the reference is compared with (a window
 * matches only part of the candidate)
 */
export const findPeak = (
  reference: readonly number[],
  candidate: readonly number[],
  { center = 0, radius = MAX_SHIFT }: Search = {},
  candidateCount: (shift: number) => number = () => candidate.length
): Peak => {
  const lowest = center - radius
  const size = Math.round((2 * radius) / BIN) + 1
  const bins = histogramOf(reference, candidate, lowest, size)
  const best = highestBin(bins)
  const shift = lowest + best * BIN
  const a = reference.length
  const b = candidateCount(shift)
  const norm = Math.sqrt(a * (1 - a * MEAN_WEIGHT) * b * (1 - b * MEAN_WEIGHT))
  if (!(norm > 0)) return { shift, score: 0, ratio: 0 }
  const scoreOf = (value: number) => (value - a * b * MEAN_WEIGHT) / norm
  const score = scoreOf(bins[best])
  const second = highestBin(bins, best, Math.round(SAME_PEAK / BIN))
  const next = second < 0 ? 0 : scoreOf(bins[second])
  return { shift, score, ratio: score / Math.max(next, 1e-6) }
}
