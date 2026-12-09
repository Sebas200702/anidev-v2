/**
 * Subtitle payload normalization — converts SRT cues to browser-ready WEBVTT.
 *
 * @module domains/streaming/playlist/vtt
 */

/** Matches SRT cue timestamp ranges (`HH:MM:SS,mmm --> HH:MM:SS,mmm`). */
const SRT_TIMESTAMP_ARROW =
  /(\d{1,2}:\d{2}:\d{2}),(\d{3})(\s+-->\s+)(\d{1,2}:\d{2}:\d{2}),(\d{3})/g

/**
 * Normalizes a raw subtitle payload (WEBVTT or SRT) into valid WEBVTT.
 *
 * @param rawText - Upstream subtitle text (possibly with UTF-8 BOM or CRLF)
 * @returns Normalized WEBVTT text using LF line endings
 */
export const normalizeToWebVtt = (rawText: string): string => {
  const normalized = rawText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  if (normalized.trimStart().startsWith('WEBVTT')) {
    return normalized
  }
  const converted = normalized.replace(SRT_TIMESTAMP_ARROW, '$1.$2$3$4.$5')
  return `WEBVTT\n\n${converted}`
}
