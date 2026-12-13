/**
 * Active line with hysteresis against clock jitter.
 *
 * @module domains/player/utils/lyric-timing/active-line
 */
import { LINE_HYSTERESIS_MS } from './constants'
import type { LyricLine } from './types'
import { findActiveLine } from './util'

/**
 * Like `findActiveLine`, but stays on `previous` when the clock only went
 * back a hair behind its start: one flip per line change, none back and
 * forth. Forward moves and real seeks resolve at once.
 */
export const selectActiveLine = (
  lines: LyricLine[],
  timeMs: number,
  offsetMs: number,
  previous: number
): number => {
  const next = findActiveLine(lines, timeMs, offsetMs)
  if (next >= previous || previous < 0) return next
  const startMs = lines[previous]?.timeMs
  if (startMs === undefined) return next
  const isJitter = startMs - (timeMs + offsetMs) <= LINE_HYSTERESIS_MS
  return isJitter && next === previous - 1 ? previous : next
}
