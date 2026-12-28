/**
 * Shift of each window of the reference cut.
 *
 * @module domains/player/engines/episode/cue-align/windows
 */
import { findPeak, type Peak, type Search } from './correlate'

/** A window with fewer lines says nothing about its shift. */
const MIN_WINDOW_CUES = 8

export interface WindowPeak extends Peak {
  /** Start of the window on the reference timeline. */
  from: number
}

/** Cues of the sorted list before `at`. */
const countBefore = (starts: readonly number[], at: number): number => {
  let low = 0
  let high = starts.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (starts[middle] < at) low = middle + 1
    else high = middle
  }
  return low
}

/** Best shift of every window of `length` seconds, `step` seconds apart. */
export const windowPeaks = (
  reference: readonly number[],
  candidate: readonly number[],
  length: number,
  step: number,
  search?: Search
): WindowPeak[] => {
  const peaks: WindowPeak[] = []
  for (let from = 0; from < (reference.at(-1) ?? 0); from += step) {
    const lines = reference.slice(
      countBefore(reference, from),
      countBefore(reference, from + length)
    )
    if (lines.length < MIN_WINDOW_CUES) continue
    const peak = findPeak(
      lines,
      candidate,
      search,
      (shift) =>
        countBefore(candidate, from + length - shift) -
        countBefore(candidate, from - shift)
    )
    peaks.push({ ...peak, from })
  }
  return peaks
}
