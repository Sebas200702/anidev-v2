/**
 * @module domains/music/services/music-lyrics/helpers
 * @remarks Maps stored rows to the lyrics served by the API.
 */
import type {
  MusicLyricCutRow,
  MusicLyricsRow,
} from '@music/repositories/music-lyrics'
import { mergeTranslation, parseLrc } from './lrc-parser'
import type { MusicLyrics, MusicLyricLine } from './types'
import { cleanAlignedLines } from './word-timing'

/** Builds the raw (unaligned) lyrics from a stored row. */
export const mapRawLyrics = (row: MusicLyricsRow): MusicLyrics => {
  const timed = row.synced && row.lrc ? parseLrc(row.lrc) : []
  if (timed.length > 0) {
    const translation = row.translationLrc ? parseLrc(row.translationLrc) : []
    return {
      source: row.source,
      synced: true,
      aligned: false,
      lines: mergeTranslation(timed, translation),
      ...(row.plain ? { plain: row.plain } : {}),
    }
  }
  const plain = row.plain ?? ''
  const lines: MusicLyricLine[] = plain
    .split(/\r?\n/)
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) => ({ text }))
  return {
    source: row.source,
    synced: false,
    aligned: false,
    lines,
    ...(plain ? { plain } : {}),
  }
}

/** Builds the aligned lyrics from an `aligned` cut row. */
export const mapAlignedCut = (
  cut: MusicLyricCutRow,
  source: string
): MusicLyrics => ({
  source,
  synced: true,
  aligned: true,
  ...(cut.confidence != null ? { confidence: cut.confidence } : {}),
  lines: cleanAlignedLines(cut.lines ?? []),
})
