/**
 * Syllable-level timing of one lyric line.
 *
 * @module domains/player/utils/lyric-timing/line-syllables
 * @remarks
 * Priority: real `line.words` (syllables derived inside each word when the
 * source has none), then inline enhanced LRC tags, then syllable weights.
 */
import { WORD_TAG } from './constants'
import { parseWords } from './util'
import { normalizeWords } from './words'
import { buildSyllableTiming, deriveSyllables } from './syllable-weights'
import type { LyricLine, LyricWord } from './types'

const withSyllables = (word: LyricWord): LyricWord =>
  word.syllables?.length ? word : { ...word, syllables: deriveSyllables(word) }

/**
 * Words of `line` with their syllables, always filled.
 *
 * @param line - The line as served
 * @param window - Sung window from `getLineWindow`
 */
export const getLineSyllables = (
  line: LyricLine,
  window: { startMs: number; endMs: number }
): LyricWord[] => {
  const { startMs } = window
  const endMs =
    line.endMs !== undefined && line.endMs > startMs
      ? Math.min(window.endMs, line.endMs)
      : window.endMs
  if (line.words?.length)
    return normalizeWords(line.words, startMs, endMs).map(withSyllables)
  if (new RegExp(WORD_TAG.source).test(line.text))
    return parseWords(line.text, startMs, endMs).map(withSyllables)
  return buildSyllableTiming(line.text, startMs, endMs)
}
