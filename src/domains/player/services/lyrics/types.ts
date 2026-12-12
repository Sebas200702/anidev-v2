/**
 * Types of the lyrics service.
 *
 * @module domains/player/services/lyrics/types
 */
import type { LyricLine } from '@player/utils/lyric-timing'

/** Lyrics ready to show. */
export interface LyricsData {
  lines: LyricLine[]
  /** Lines carry times, so the karaoke highlight can run. */
  isSynced: boolean
  /** The cut of this version is still being aligned (times are approximate). */
  isPending: boolean
}

/** Outcome of a lyrics request. */
export type LyricsResult =
  | { status: 'ready'; data: LyricsData }
  | { status: 'empty' }
  | { status: 'error' }
