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

const toMs = (minutes: string, seconds: string, fraction?: string): number =>
  Number(minutes) * 60_000 +
  Number(seconds) * 1000 +
  (fraction ? Math.round(Number(`0.${fraction}`) * 1000) : 0)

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

/** 0-1 share of the line already sung (linear). */
export const getLineProgress = (
  lines: LyricLine[],
  index: number,
  timeMs: number,
  offsetMs = 0
): number => {
  const window = getLineWindow(lines, index)
  if (!window) return 0
  const { startMs, endMs } = window
  return clamp01((timeMs + offsetMs - startMs) / (endMs - startMs))
}

/** Removes enhanced LRC word tags from a line's text. */
export const stripWordTags = (text: string): string =>
  text.replace(WORD_TAG, '').replace(/\s+/g, ' ').trim()

const splitTagged = (text: string, startMs: number, endMs: number) => {
  const tags = [...text.matchAll(WORD_TAG)]
  const words: LyricWord[] = []
  const head = text.slice(0, tags[0].index).trim()
  if (head) words.push({ text: head, startMs, endMs: toTagMs(tags[0]) })
  tags.forEach((tag, position) => {
    const next = tags[position + 1]
    const from = (tag.index ?? 0) + tag[0].length
    const label = text.slice(from, next?.index).trim()
    if (label)
      words.push({
        text: label,
        startMs: toTagMs(tag),
        endMs: next ? toTagMs(next) : endMs,
      })
  })
  return words
}

const toTagMs = ([, minutes, seconds, fraction]: RegExpMatchArray): number =>
  toMs(minutes, seconds, fraction)

/**
 * Words of a line with their time windows: from enhanced LRC tags when the
 * text has them, else spread over the line in proportion to their length.
 */
export const parseWords = (
  text: string,
  startMs: number,
  endMs: number
): LyricWord[] => {
  if (new RegExp(WORD_TAG.source).test(text))
    return splitTagged(text, startMs, endMs)
  const parts = text.split(/\s+/).filter(Boolean)
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  if (total === 0) return []
  let cursor = startMs
  return parts.map((part) => {
    const length = ((endMs - startMs) * part.length) / total
    const word = { text: part, startMs: cursor, endMs: cursor + length }
    cursor += length
    return word
  })
}

/** 0-1 share of a word already sung (linear). */
export const getWordFill = (word: LyricWord, timeMs: number): number =>
  word.endMs <= word.startMs
    ? Number(timeMs >= word.endMs)
    : clamp01((timeMs - word.startMs) / (word.endMs - word.startMs))
