/**
 * Subtitle payload normalization — converts SRT and ASS to browser-ready WEBVTT.
 *
 * @module domains/streaming/playlist/vtt
 */

import { repairMojibake } from '@utils/text-encoding'
import { assToWebVtt, isAssScript } from './ass'

/** Matches SRT cue timestamp ranges (`HH:MM:SS,mmm --> HH:MM:SS,mmm`). */
const SRT_TIMESTAMP_ARROW =
  /(\d{1,2}:\d{2}:\d{2}),(\d{3})(\s+-->\s+)(\d{1,2}:\d{2}:\d{2}),(\d{3})/g

/**
 * Normalizes a raw subtitle payload (WEBVTT, SRT or ASS) into valid WEBVTT.
 *
 * @param rawText - Upstream subtitle text (possibly with UTF-8 BOM or CRLF)
 * @returns Normalized WEBVTT text using LF line endings
 */
export const normalizeToWebVtt = (rawText: string): string => {
  const normalized = rawText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(repairMojibake)
    .join('\n')
  if (normalized.trimStart().startsWith('WEBVTT')) {
    return normalized
  }
  if (isAssScript(normalized)) return assToWebVtt(normalized)
  const converted = normalized.replace(SRT_TIMESTAMP_ARROW, '$1.$2$3$4.$5')
  return `WEBVTT\n\n${converted}`
}
