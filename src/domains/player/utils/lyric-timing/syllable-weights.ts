/**
 * Deterministic syllable timing: the fallback when no source has real word
 * timing.
 *
 * @module domains/player/utils/lyric-timing/syllable-weights
 * @remarks
 * Words and punctuation are separated by a {@link PAUSE_WEIGHT} gap; the sung
 * span is trimmed to at most {@link MAX_UNIT_MS} per weight unit.
 */
import { MAX_UNIT_MS, PAUSE_WEIGHT } from './constants'
import { type SyllablePiece, splitWord } from './syllable-split'
import type { LyricSyllable, LyricWord } from './types'

export { splitWord } from './syllable-split'
export type { SyllablePiece } from './syllable-split'

const round = (value: number): number => Math.round(value)

/**
 * Spreads `pieces` over `[startMs, endMs]` in proportion to their weights.
 * Zero-weight pieces (lone punctuation) take no time.
 */
export const spreadPieces = (
  pieces: SyllablePiece[],
  startMs: number,
  endMs: number
): LyricSyllable[] => {
  const total = pieces.reduce((sum, piece) => sum + piece.weight, 0)
  if (total === 0) return []
  let cursor = startMs
  let used = 0
  return pieces.map(({ text, weight }) => {
    used += weight
    const to =
      used === total
        ? endMs
        : round(startMs + ((endMs - startMs) * used) / total)
    const syllable = { text, startMs: round(cursor), endMs: to }
    cursor = to
    return syllable
  })
}

/** Syllables of a word that already has real start and end times. */
export const deriveSyllables = (word: LyricWord): LyricSyllable[] =>
  spreadPieces(splitWord(word.text).pieces, word.startMs, word.endMs)

/**
 * Words of `text` with weight-based syllables over `[startMs, endMs]`.
 * The sung span ends after at most {@link MAX_UNIT_MS} per weight unit so a
 * short line followed by a long gap is not dragged out.
 */
export const buildSyllableTiming = (
  text: string,
  startMs: number,
  endMs: number
): LyricWord[] => {
  const parsed = text
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => ({ token, ...splitWord(token) }))
  const sung = parsed.reduce(
    (sum, { pieces }) => sum + pieces.reduce((s, p) => s + p.weight, 0),
    0
  )
  if (sung === 0) return []
  const gapAfter = (position: number): number =>
    position < parsed.length - 1
      ? (1 + parsed[position].pauses) * PAUSE_WEIGHT
      : 0
  const total = sung + parsed.reduce((sum, _, i) => sum + gapAfter(i), 0)
  const unit = Math.min((endMs - startMs) / total, MAX_UNIT_MS)
  let cursor = startMs
  return parsed.map(({ token, pieces }, position) => {
    const weight = pieces.reduce((sum, piece) => sum + piece.weight, 0)
    const wordStart = cursor
    const wordEnd = wordStart + weight * unit
    cursor = wordEnd + gapAfter(position) * unit
    const syllables = spreadPieces(pieces, round(wordStart), round(wordEnd))
    return {
      text: token,
      startMs: round(wordStart),
      endMs: round(wordEnd),
      syllables,
    }
  })
}
