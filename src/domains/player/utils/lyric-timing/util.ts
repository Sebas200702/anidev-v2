/**
 * Active line, line progress and word timing of the karaoke view.
 *
 * @module domains/player/utils/lyric-timing/util
 * @remarks
 * Pure functions over `timeMs`. The user offset is added to the playback
 * time: a positive offset shows lines earlier. Lines carry only a start time
 * (`GET /api/music/:id/lyrics`), so a line ends where the next one starts and
 * words are spread over it, unless the text holds enhanced LRC word tags.
 */
import { LAST_LINE_MS, MAX_LINE_MS, WORD_TAG } from './constants'
import type { LyricLine, LyricWord } from './types'

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value))

/**
 * Index of the line being sung, by binary search; `-1` before the first line
 * and for unsynced lyrics.
 *
 * @param lines - Lines sorted by `timeMs`
 * @param timeMs - Playback position
 * @param offsetMs - User offset added to the position
 */
export const findActiveLine = (
  lines: LyricLine[],
  timeMs: number,
  offsetMs = 0
): number => {
  if (lines.length === 0 || lines[0].timeMs === undefined) return -1
  const target = timeMs + offsetMs
  let low = 0
  let high = lines.length - 1
  let found = -1
  while (low <= high) {
    const middle = (low + high) >> 1
    if ((lines[middle].timeMs ?? Number.POSITIVE_INFINITY) <= target) {
      found = middle
      low = middle + 1
    } else high = middle - 1
  }
  return found
}

/** Window `[start, end]` in which a line is sung. */
export const getLineWindow = (
  lines: LyricLine[],
  index: number
): { startMs: number; endMs: number } | undefined => {
  const startMs = lines[index]?.timeMs
  if (startMs === undefined) return undefined
  const nextMs = lines[index + 1]?.timeMs ?? startMs + LAST_LINE_MS
  return { startMs, endMs: Math.min(nextMs, startMs + MAX_LINE_MS) }
}

/** Removes enhanced LRC word tags from a line's text. */
export const stripWordTags = (text: string): string =>
  text.replace(WORD_TAG, '').replace(/\s+/g, ' ').trim()

/** 0-1 share of a word already sung (linear). */
export const getWordFill = (word: LyricWord, timeMs: number): number =>
  word.endMs <= word.startMs
    ? Number(timeMs >= word.endMs)
    : clamp01((timeMs - word.startMs) / (word.endMs - word.startMs))
