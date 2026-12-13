/**
 * Per-line decision between word sync and whole-line highlight.
 *
 * @module domains/player/utils/lyric-timing/sync-plan
 * @remarks
 * `line`: the line is one unit (active, past or next). `word`: the rebuilt
 * words fill as they are sung. In `auto`, a line needs
 * {@link WORD_SYNC_MIN_LINE_SCORE} and the song average
 * {@link WORD_SYNC_MIN_SONG_SCORE}.
 */
import {
  LYRICS_WORD_SYNC_MODE,
  WORD_SYNC_MIN_LINE_SCORE,
  WORD_SYNC_MIN_SONG_SCORE,
} from './constants'
import type { LyricsSyncMode } from './constants'
import { scoreLineTiming } from './line-quality'
import type { LyricLine, LyricWord } from './types'
import { getLineWindow } from './util'

/** What one line renders as. */
export interface LineSyncPlan {
  mode: 'word' | 'line'
  score: number
  /** Rebuilt words, only in `word` mode. */
  words?: LyricWord[]
}

/**
 * @param lines - Resolved lines of the song
 * @param preference - Viewer choice; the global switch can only narrow it
 */
export const planLyricSync = (
  lines: LyricLine[],
  preference: LyricsSyncMode = 'auto'
): LineSyncPlan[] => {
  const isLineOnly = preference === 'line' || LYRICS_WORD_SYNC_MODE === 'line'
  const isForced = preference === 'word' && LYRICS_WORD_SYNC_MODE === 'word'
  const scored = lines.map((line, index) => {
    const window = getLineWindow(lines, index)
    if (!window || isLineOnly || !line.words?.length) return undefined
    return scoreLineTiming(line, window)
  })
  const timed = scored.filter((entry) => entry !== undefined)
  const average =
    timed.length === 0
      ? 0
      : timed.reduce((sum, entry) => sum + entry.score, 0) / timed.length
  const isSongOff = !isForced && average < WORD_SYNC_MIN_SONG_SCORE
  return scored.map((entry) => {
    if (!entry) return { mode: 'line', score: 0 }
    const isWord =
      preference === 'word' ||
      (!isSongOff && entry.score >= WORD_SYNC_MIN_LINE_SCORE)
    return isWord
      ? { mode: 'word', score: entry.score, words: entry.rebuilt.words }
      : { mode: 'line', score: entry.score }
  })
}
