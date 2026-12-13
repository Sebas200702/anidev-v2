/**
 * Letters of a long syllable, for the per-letter swell.
 *
 * @module domains/player/utils/lyric-timing/syllable-letters
 */
import { LONG_SYLLABLE_MS, MAX_SWELL_LETTERS } from './constants'
import type { LyricSyllable } from './types'

const SWELLS = /^[\p{Script=Latin}\p{Script=Hangul}'’]+\p{P}*$/u

/**
 * Letters of `syllable` when it is long enough to swell; `undefined` for
 * short ones, CJK, kana and anything over {@link MAX_SWELL_LETTERS}.
 * Trailing punctuation stays on the last letter.
 */
export const getSyllableLetters = (
  syllable: LyricSyllable
): string[] | undefined => {
  if (syllable.endMs - syllable.startMs <= LONG_SYLLABLE_MS) return undefined
  if (!SWELLS.test(syllable.text)) return undefined
  const letters = [...syllable.text]
  const lastLetter = letters.findLastIndex((char) => /[\p{L}']/u.test(char))
  const merged = [
    ...letters.slice(0, lastLetter),
    letters.slice(lastLetter).join(''),
  ]
  return merged.length <= MAX_SWELL_LETTERS ? merged : undefined
}
