/**
 * Types of the lyrics service.
 *
 * @module domains/player/services/lyrics/types
 */
import type { LayerLanguage, LyricLine } from '@player/utils/lyric-timing'

/** Lyrics ready to show. */
export interface LyricsData {
  lines: LyricLine[]
  /** Lines carry times, so the karaoke highlight can run. */
  isSynced: boolean
  /** The cut of this version is still being aligned (times are approximate). */
  isPending: boolean
  /** Lines are aligned to the playing cut, so no timing drift warning. */
  isAligned: boolean
  romajiStatus?: 'ready' | 'partial' | 'latin' | 'unavailable'
  /** Translations present or available on request. */
  languages: LayerLanguage[]
}

/** Outcome of a lyrics request. */
export type LyricsResult =
  | { status: 'ready'; data: LyricsData }
  | { status: 'empty' }
  | { status: 'error' }
