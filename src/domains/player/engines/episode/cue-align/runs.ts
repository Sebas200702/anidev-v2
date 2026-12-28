/**
 * Shifts that neighbouring windows agree on.
 *
 * @module domains/player/engines/episode/cue-align/runs
 */
import { windowPeaks, type WindowPeak } from './windows'

export const WINDOW = 120
const STEP = 60
/** Below this a window matched by chance. */
const MIN_WINDOW_SCORE = 0.3
/** Two cue starts this close are the same line. */
export const TOLERANCE = 0.3

/** A shift that neighbouring windows agree on. */
export interface Run {
  shift: number
  /** Reference time where its first and last windows start. */
  first: number
  last: number
}

const agree = (a: number, b: number) => Math.abs(a - b) <= TOLERANCE

/** Runs of two or more neighbouring windows, equal neighbours merged. */
const runsOf = (peaks: readonly WindowPeak[]): Run[] => {
  const runs: Run[] = []
  const reliable = peaks.filter(({ score }) => score >= MIN_WINDOW_SCORE)
  let group: WindowPeak[] = []
  const close = () => {
    if (group.length > 1) {
      const shift = group[group.length >> 1].shift
      const first = group[0].from
      const last = group[group.length - 1].from
      const held = runs.at(-1)
      if (held && agree(held.shift, shift)) held.last = last
      else runs.push({ shift, first, last })
    }
    group = []
  }
  for (const peak of reliable) {
    const previous = group.at(-1)
    const isNext =
      previous &&
      peak.from - previous.from === STEP &&
      agree(previous.shift, peak.shift)
    if (!isNext) close()
    group.push(peak)
  }
  close()
  return runs
}

/** The supported shifts of the candidate, in the order they play. */
export const supportedRuns = (
  reference: readonly number[],
  candidate: readonly number[]
): Run[] => runsOf(windowPeaks(reference, candidate, WINDOW, STEP))
