/**
 * Timing quality of one line, to decide whether word sync can be trusted.
 *
 * @module domains/player/utils/lyric-timing/line-quality
 * @remarks
 * Recognised word times are coarse (about 0.5 s steps, clamped to the
 * minimum duration, or substituted words). The score is the product of four
 * 0-1 factors, so one bad aspect is enough to drop the line:
 * match with the displayed text, plausible durations, coverage of the line
 * and precision (no time-step quantisation, no synthetic uniform words).
 */
import {
  MIN_WORD_COVERAGE,
  PLAUSIBLE_WORD_MS,
  QUANTISE_STEP_MS,
  QUANTISE_TOLERANCE_MS,
} from './constants'
import { rebuildWords } from './rebuild-words'
import type { RebuiltWords } from './rebuild-words'
import type { LyricLine, LyricWord } from './types'

/** Factors and result of {@link scoreLineTiming}. */
export interface LineQuality {
  score: number
  match: number
  plausible: number
  coverage: number
  precision: number
  rebuilt: RebuiltWords
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value))

const getPlausible = (words: LyricWord[]): number => {
  const [min, max] = PLAUSIBLE_WORD_MS
  const fit = words.filter(({ startMs, endMs }) => {
    const length = endMs - startMs
    return length >= min && length <= max
  })
  return fit.length / words.length
}

const getPrecision = (words: LyricWord[], startMs: number): number => {
  if (words.length < 4) return 1
  const steps = words.filter(({ startMs: from }) => {
    const rest = (from - startMs) % QUANTISE_STEP_MS
    return Math.min(rest, QUANTISE_STEP_MS - rest) <= QUANTISE_TOLERANCE_MS
  }).length
  const lengths = words.map(({ startMs: from, endMs }) => endMs - from)
  const median = [...lengths].sort((a, b) => a - b)[lengths.length >> 1]
  const uniform = lengths.filter(
    (length) => Math.abs(length - median) <= median * 0.08
  ).length
  const isQuantised = steps / words.length >= 0.6
  const isUniform = uniform / words.length >= 0.8
  return isQuantised || isUniform ? 0.3 : 1
}

/**
 * @param line - The line as served (original text and recognised words)
 * @param window - Sung window from `getLineWindow`
 */
export const scoreLineTiming = (
  line: LyricLine,
  window: { startMs: number; endMs: number }
): LineQuality => {
  const asr = line.words ?? []
  const rebuilt = rebuildWords(line.text, asr, window.startMs, window.endMs)
  if (asr.length === 0 || rebuilt.words.length === 0)
    return {
      score: 0,
      match: 0,
      plausible: 0,
      coverage: 0,
      precision: 0,
      rebuilt,
    }
  const span = Math.max(1, window.endMs - window.startMs)
  const sung = asr.reduce((sum, { startMs, endMs }) => sum + endMs - startMs, 0)
  const match = rebuilt.anchored / rebuilt.words.length
  const plausible = getPlausible(asr)
  const coverage = clamp01(sung / span / MIN_WORD_COVERAGE)
  const precision = getPrecision(asr, window.startMs)
  return {
    score: match * plausible * coverage * precision,
    match,
    plausible,
    coverage,
    precision,
    rebuilt,
  }
}
