/**
 * Lines up the cues of two cuts of an episode, by their start times alone, so
 * it works across languages.
 *
 * @module domains/player/engines/episode/cue-align/util
 * @remarks
 * Thresholds measured against audio: another episode of a series scores at
 * most 0.09, the right one at least 0.2.
 */
import { findPeak } from './correlate'
import { TOLERANCE } from './runs'
import { fitStretches } from './stretches'
import type { Alignment } from './types'
import { windowPeaks } from './windows'

const OTHER_EPISODE_SCORE = 0.15
const CONSTANT_SCORE = 0.2
const CONSTANT_RATIO = 2
/** Share of the 4-minute windows that must agree with a constant shift. */
const CONSTANT_AGREEMENT = 0.8
const AGREEMENT_WINDOW = 240
const AGREEMENT_RADIUS = 20
/** Two starts closer than this are one pulse. */
const SAME_PULSE = 0.3

const pulses = (starts: readonly number[]): number[] => {
  const kept: number[] = []
  for (const at of [...starts].sort((a, b) => a - b))
    if (at - (kept.at(-1) ?? Number.NEGATIVE_INFINITY) >= SAME_PULSE)
      kept.push(at)
  return kept
}

/**
 * @param referenceStarts - Cue start times of the cut on screen, in seconds
 * @param candidateStarts - Cue start times of the cut to move
 */
export const alignCues = (
  referenceStarts: readonly number[],
  candidateStarts: readonly number[]
): Alignment => {
  const reference = pulses(referenceStarts)
  const candidate = pulses(candidateStarts)
  if (!reference.length || !candidate.length) return { kind: 'different' }
  const { shift, score, ratio } = findPeak(reference, candidate)
  if (score < OTHER_EPISODE_SCORE) return { kind: 'different' }
  if (score >= CONSTANT_SCORE && ratio >= CONSTANT_RATIO) {
    const windows = windowPeaks(
      reference,
      candidate,
      AGREEMENT_WINDOW,
      AGREEMENT_WINDOW,
      { center: shift, radius: AGREEMENT_RADIUS }
    )
    const agreeing = windows.filter(
      (window) => Math.abs(window.shift - shift) <= TOLERANCE
    )
    if (agreeing.length >= windows.length * CONSTANT_AGREEMENT)
      return { kind: 'constant', shift }
  }
  const stretches = fitStretches(reference, candidate)
  if (!stretches) return { kind: 'different' }
  return stretches.length === 1
    ? { kind: 'constant', shift: stretches[0].shift }
    : { kind: 'piecewise', stretches }
}

/**
 * Whether the two cue lists are of the same episode, even when no shift fits.
 */
export const isSameEpisode = (
  referenceStarts: readonly number[],
  candidateStarts: readonly number[]
): boolean => {
  const reference = pulses(referenceStarts)
  const candidate = pulses(candidateStarts)
  if (!reference.length || !candidate.length) return false
  return findPeak(reference, candidate).score >= OTHER_EPISODE_SCORE
}

/**
 * Shift of the candidate at one of its times, `null` for another episode.
 *
 * @param at - Seconds on the candidate timeline
 */
export const shiftAt = (alignment: Alignment, at: number): number | null => {
  if (alignment.kind === 'different') return null
  if (alignment.kind === 'constant') return alignment.shift
  const held = alignment.stretches.findLast(({ from }) => from <= at)
  return (held ?? alignment.stretches[0]).shift
}
