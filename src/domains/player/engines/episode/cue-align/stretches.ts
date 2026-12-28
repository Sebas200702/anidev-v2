/**
 * Fits one shift per stretch when a single one does not hold.
 *
 * @module domains/player/engines/episode/cue-align/stretches
 */
import { supportedRuns, TOLERANCE, WINDOW, type Run } from './runs'
import type { Stretch } from './types'

/** Share of a stretch's cues that must land on a reference cue. */
const MIN_MATCHED = 0.35
/** A stretch with fewer lines is a chance match, not another cut. */
const MIN_STRETCH_CUES = 20

/** Whether a reference cue starts where this moved one would. */
const isMatched = (reference: readonly number[], at: number): boolean => {
  let low = 0
  let high = reference.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (reference[middle] < at - TOLERANCE) low = middle + 1
    else high = middle
  }
  return reference[low] !== undefined && reference[low] <= at + TOLERANCE
}

/** Candidate time between two runs that leaves the most cues matched. */
const boundary = (
  reference: readonly number[],
  candidate: readonly number[],
  left: Run,
  right: Run
): number => {
  const low = left.first - left.shift
  const high = right.last + WINDOW - right.shift
  const cues = candidate.filter((at) => at >= low && at <= high)
  let gain = 0
  let best = 0
  let split = cues[0] ?? low
  for (const [index, at] of cues.entries()) {
    gain +=
      Number(isMatched(reference, at + left.shift)) -
      Number(isMatched(reference, at + right.shift))
    if (gain > best) {
      best = gain
      split = cues[index + 1] ?? high
    }
  }
  return split
}

/** Cues of the stretch ending at `to` that fall inside the reference. */
const cuesOf = (
  reference: readonly number[],
  candidate: readonly number[],
  { from, shift }: Stretch,
  to: number
): number[] => {
  const end = (reference.at(-1) ?? 0) + TOLERANCE
  return candidate.filter(
    (at) => at >= from && at < to && at + shift >= 0 && at + shift <= end
  )
}

const stretchesOf = (
  reference: readonly number[],
  candidate: readonly number[],
  runs: readonly Run[]
): Stretch[] =>
  runs.map(({ shift }, index) => ({
    shift,
    from:
      index === 0
        ? 0
        : boundary(reference, candidate, runs[index - 1], runs[index]),
  }))

/** The stretches of the candidate, `undefined` when no fit is reliable. */
export const fitStretches = (
  reference: readonly number[],
  candidate: readonly number[]
): Stretch[] | undefined => {
  const runs = supportedRuns(reference, candidate)
  while (runs.length > 0) {
    const stretches = stretchesOf(reference, candidate, runs)
    const cues = stretches.map((stretch, index) =>
      cuesOf(
        reference,
        candidate,
        stretch,
        stretches[index + 1]?.from ?? Number.POSITIVE_INFINITY
      )
    )
    const short = cues.findIndex((held) => held.length < MIN_STRETCH_CUES)
    if (short >= 0) {
      runs.splice(short, 1)
      continue
    }
    const isReliable = stretches.every(({ shift }, index) => {
      const held = cues[index]
      const matched = held.filter((at) => isMatched(reference, at + shift))
      return matched.length >= held.length * MIN_MATCHED
    })
    return isReliable ? stretches : undefined
  }
  return undefined
}
