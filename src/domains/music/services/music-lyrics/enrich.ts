/**
 * Enriches served lyrics with romaji, labeled translations and availability.
 *
 * @module domains/music/services/music-lyrics/enrich
 * @remarks
 * Translations are keyed by language code and aligned to `lines` by index.
 * The scraper's generic `translation` is moved into the language it is
 * actually written in.
 * Timing the alignment worker adds to a cut line (`endMs`, `words`) is kept.
 */
import {
  detectLanguage,
  getLanguageLabel,
  romanizeLines,
} from '@music/services/lyrics-translation'
import type { MusicLyrics } from './types'

/** Returns `lyrics` with romaji, `translations` and `language`. */
export const enrichLyrics = (lyrics: MusicLyrics): MusicLyrics => {
  const texts = lyrics.lines.map((line) => line.text)
  const language = detectLanguage(texts.join('\n'))
  const romaji = romanizeLines(texts)
  const translations: NonNullable<MusicLyrics['translations']> = {}

  for (const code of ['es', 'en'] as const) {
    const legacy = lyrics.lines.map((line) => line[code] ?? null)
    if (legacy.some(Boolean))
      translations[code] = {
        source: lyrics.source,
        label: getLanguageLabel(code),
        lines: legacy,
      }
  }

  const generic = lyrics.lines.map((line) => line.translation ?? null)
  const genericText = generic.filter(Boolean).join('\n')
  if (genericText) {
    const code = detectLanguage(genericText)
    translations[code] = {
      source: lyrics.source,
      label: getLanguageLabel(code),
      lines: generic,
    }
  }

  return {
    ...lyrics,
    language,
    romajiStatus: romaji.status,
    translations,
    lines: lyrics.lines.map((line, index) => ({
      ...(line.timeMs === undefined ? {} : { timeMs: line.timeMs }),
      ...(line.endMs === undefined ? {} : { endMs: line.endMs }),
      ...(line.words?.length ? { words: line.words } : {}),
      text: line.text,
      ...(line.romaji || romaji.lines[index]
        ? { romaji: line.romaji ?? romaji.lines[index] }
        : {}),
    })),
  }
}
