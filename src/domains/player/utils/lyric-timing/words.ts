/**
 * Clean-up of word timings that come from speech recognition.
 *
 * @module domains/player/utils/lyric-timing/words
 * @remarks
 * Recognition steps leave words with no duration (a leap in the fill),
 * words that overlap and words outside their line. The result is ordered,
 * non-overlapping, inside the window and each word lasts at least
 * {@link MIN_WORD_MS}; real pauses between words are kept.
 */
import { MIN_WORD_MS } from './constants'
import type { LyricWord } from './types'

/**
 * @param words - Words of one line, in sung order
 * @param startMs - Earliest a word may start
 * @param endMs - Latest a word may end
 */
export const normalizeWords = (
  words: LyricWord[],
  startMs: number,
  endMs: number
): LyricWord[] => {
  const count = words.length
  if (count === 0 || endMs <= startMs) return words
  const starts = new Array<number>(count)
  let previous = startMs
  words.forEach((word, index) => {
    previous = Math.max(previous + (index > 0 ? MIN_WORD_MS : 0), word.startMs)
    starts[index] = Math.min(previous, endMs)
  })
  const isTight = count * MIN_WORD_MS > endMs - startMs
  for (let index = count - 1; index >= 0; index--) {
    const limit = index === count - 1 ? endMs : starts[index + 1]
    starts[index] = Math.min(starts[index], limit - MIN_WORD_MS)
  }
  starts[0] = Math.max(starts[0], startMs)
  return words.map((word, index) => {
    const from = isTight
      ? startMs + (index * (endMs - startMs)) / count
      : starts[index]
    const limit = isTight
      ? startMs + ((index + 1) * (endMs - startMs)) / count
      : index === count - 1
        ? endMs
        : starts[index + 1]
    const to = Math.min(limit, Math.max(word.endMs, from + MIN_WORD_MS))
    const startRounded = Math.round(from)
    const endRounded = Math.round(to)
    const isUnchanged =
      startRounded === word.startMs && endRounded === word.endMs
    // Syllables follow their word: stale ones are rebuilt by the caller.
    const { syllables, ...rest } = word
    return {
      ...rest,
      startMs: startRounded,
      endMs: endRounded,
      ...(isUnchanged && syllables ? { syllables } : {}),
    }
  })
}
