/**
 * Deterministic kana to romaji conversion of lyric lines (no network).
 *
 * @module domains/music/services/lyrics-translation/romaji
 * @remarks
 * Uses `wanakana`, which maps kana only. A line with kanji is left without
 * romaji instead of showing a half-converted mix; the status tells the UI how
 * much of the song was converted.
 */
import { toRomaji } from 'wanakana'
import { detectScript, hasHan, hasKana } from './script'

/** Share of Japanese lines that must convert for the status to be `ready`. */
const READY_COVERAGE = 0.6

/** How much romaji a song has. */
export type RomajiStatus = 'ready' | 'partial' | 'latin' | 'unavailable'

/** Romaji per input line (`undefined` when not converted) plus the status. */
export interface RomanizedLines {
  status: RomajiStatus
  lines: (string | undefined)[]
}

/** Converts each line; see {@link RomajiStatus}. */
export const romanizeLines = (texts: string[]): RomanizedLines => {
  const script = detectScript(texts.join('\n'))
  if (script === 'latin' || texts.length === 0)
    return { status: 'latin', lines: texts.map(() => undefined) }
  if (script !== 'kana')
    return { status: 'unavailable', lines: texts.map(() => undefined) }

  const lines = texts.map((text) =>
    hasKana(text) && !hasHan(text) ? toRomaji(text) : undefined
  )
  const japanese = texts.filter((text) => hasKana(text) || hasHan(text)).length
  const converted = lines.filter(Boolean).length
  if (converted === 0) return { status: 'unavailable', lines }
  return {
    status: converted / japanese >= READY_COVERAGE ? 'ready' : 'partial',
    lines,
  }
}
