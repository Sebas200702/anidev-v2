/**
 * @module domains/music/services/music-lyrics/word-timing
 * @remarks
 * Clean-up of the timings a speech-recognition alignment leaves in a cut:
 * lines ordered and ending where the next begins, and words that are ordered,
 * non-overlapping, inside their line and never zero-length (a zero-length word
 * makes the karaoke fill leap). Real pauses between words are kept.
 */
import { MIN_WORD_MS } from './constants'
import type { MusicLyricLine, MusicLyricWord } from './types'

const normalizeWords = (
  words: MusicLyricWord[],
  startMs: number,
  endMs: number
): MusicLyricWord[] => {
  const count = words.length
  const span = endMs - startMs
  const starts = new Array<number>(count)
  let previous = startMs
  for (const [index, word] of words.entries()) {
    previous = Math.max(previous + (index > 0 ? MIN_WORD_MS : 0), word.startMs)
    starts[index] = Math.min(previous, endMs)
  }
  for (let index = count - 1; index >= 0; index--) {
    const limit = index === count - 1 ? endMs : starts[index + 1]
    starts[index] = Math.max(
      startMs,
      Math.min(starts[index], limit - MIN_WORD_MS)
    )
  }
  const isTight = count * MIN_WORD_MS > span
  const boundary = (index: number) =>
    isTight ? startMs + (index * span) / count : starts[index]
  return words.map(({ syllables: _stale, ...word }, index) => {
    const from = boundary(index)
    const limit = index === count - 1 ? endMs : boundary(index + 1)
    const to = Math.min(limit, Math.max(word.endMs, from + MIN_WORD_MS))
    return { ...word, startMs: Math.round(from), endMs: Math.round(to) }
  })
}

/** Orders the lines and cleans their end and words; input is not mutated. */
export const cleanAlignedLines = (
  lines: MusicLyricLine[]
): MusicLyricLine[] => {
  const sorted = lines
    .map((line, index) => ({ line, index }))
    .toSorted(
      (a, b) => (a.line.timeMs ?? 0) - (b.line.timeMs ?? 0) || a.index - b.index
    )
    .map(({ line }) => line)
  return sorted.map((line, index) => {
    const { timeMs, endMs, words } = line
    if (timeMs === undefined) return line
    const nextMs = sorted[index + 1]?.timeMs
    const cappedEnd =
      endMs !== undefined && nextMs !== undefined
        ? Math.min(endMs, nextMs)
        : endMs
    const end =
      cappedEnd === undefined ? undefined : Math.max(timeMs, cappedEnd)
    const limit = end ?? words?.at(-1)?.endMs
    return {
      ...line,
      ...(end === undefined ? {} : { endMs: end }),
      ...(words?.length && limit !== undefined && limit > timeMs
        ? { words: normalizeWords(words, timeMs, limit) }
        : {}),
    }
  })
}
