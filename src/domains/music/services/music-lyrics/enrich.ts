/**
 * Enriches served lyrics with romaji, labeled translations and availability.
 *
 * @module domains/music/services/music-lyrics/enrich
 * @remarks
 * Translations are keyed by language code and aligned to `lines` by index.
 * The scraper's generic `translation` is moved into the language it is
 * actually written in; machine translations are added only on request.
 * Timing the alignment worker adds to a cut line (`endMs`, `words`) is kept.
 */
import { LYRICS_TRANSLATION_TARGETS } from '@music/constants'
import {
  detectLanguage,
  getLanguageLabel,
  romanizeLines,
} from '../lyrics-translation'
import type { LyricsTranslator } from '../lyrics-translation/service'
import type { MusicLyrics } from './types'

/** Options of {@link enrichLyrics}. */
export interface EnrichOptions {
  translator: Pick<LyricsTranslator, 'isEnabled' | 'translate'>
  /** Machine translation to produce now (`es`, `en`). */
  lang?: string
}

const MACHINE = 'machine'

/** Returns `lyrics` with romaji, `translations`, `onDemand` and `language`. */
export const enrichLyrics = async (
  musicId: number,
  lyrics: MusicLyrics,
  { translator, lang }: EnrichOptions
): Promise<MusicLyrics> => {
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

  if (
    lang &&
    translator.isEnabled &&
    !translations[lang] &&
    (LYRICS_TRANSLATION_TARGETS as readonly string[]).includes(lang)
  ) {
    const lines = await translator.translate(musicId, lang, texts, language)
    if (lines)
      translations[lang] = {
        source: MACHINE,
        label: getLanguageLabel(lang),
        lines,
      }
  }

  const onDemand =
    translator.isEnabled && language !== 'und'
      ? LYRICS_TRANSLATION_TARGETS.filter((code) => !translations[code]).map(
          (code) => ({ code, label: getLanguageLabel(code) })
        )
      : []

  return {
    ...lyrics,
    language,
    romajiStatus: romaji.status,
    translations,
    onDemand,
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
