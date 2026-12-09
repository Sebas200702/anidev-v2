/**
 * Canonical BCP-47 subtitle language normalization and source language metadata.
 *
 * @module domains/streaming/languages
 */

/** Subtitle delivery mode for a playback source. */
export type SubtitleType = 'softsub' | 'hardsub' | 'none'

/** Canonical BCP-47 language code paired with a native display label. */
export interface NormalizedSubtitleLanguage {
  code: string
  label: string
}

/** Audio and subtitle delivery metadata attached to each playback source. */
export interface SourceLanguageMetadata {
  audioLanguage: string
  subtitleType: SubtitleType
  hardsubLanguage: string | null
  hasSubtitles: boolean
}

const ES: NormalizedSubtitleLanguage = { code: 'es', label: 'Español' }
const ES_419: NormalizedSubtitleLanguage = {
  code: 'es-419',
  label: 'Español (Latinoamérica)',
}
const PT: NormalizedSubtitleLanguage = { code: 'pt', label: 'Português' }
const PT_BR: NormalizedSubtitleLanguage = {
  code: 'pt-BR',
  label: 'Português (Brasil)',
}
const EN: NormalizedSubtitleLanguage = { code: 'en', label: 'English' }
const FR: NormalizedSubtitleLanguage = { code: 'fr', label: 'Français' }
const DE: NormalizedSubtitleLanguage = { code: 'de', label: 'Deutsch' }
const IT: NormalizedSubtitleLanguage = { code: 'it', label: 'Italiano' }
const JA: NormalizedSubtitleLanguage = { code: 'ja', label: '日本語' }
const KO: NormalizedSubtitleLanguage = { code: 'ko', label: '한국어' }
const AR: NormalizedSubtitleLanguage = { code: 'ar', label: 'العربية' }
const RU: NormalizedSubtitleLanguage = { code: 'ru', label: 'Русский' }
const ZH: NormalizedSubtitleLanguage = { code: 'zh', label: '中文' }
const ZH_TW: NormalizedSubtitleLanguage = { code: 'zh-TW', label: '繁體中文' }
const ID: NormalizedSubtitleLanguage = { code: 'id', label: 'Bahasa Indonesia' }
const TR: NormalizedSubtitleLanguage = { code: 'tr', label: 'Türkçe' }
const VI: NormalizedSubtitleLanguage = { code: 'vi', label: 'Tiếng Việt' }
const PL: NormalizedSubtitleLanguage = { code: 'pl', label: 'Polski' }
const TH: NormalizedSubtitleLanguage = { code: 'th', label: 'ไทย' }

const SUBTITLE_LANGUAGE_MAP: Record<string, NormalizedSubtitleLanguage> = {
  es: ES,
  sp: ES,
  spa: ES,
  spanish: ES,
  'es-419': ES_419,
  'spanish (latin america)': ES_419,
  pt: PT,
  po: PT,
  por: PT,
  portuguese: PT,
  pob: PT_BR,
  'pt-br': PT_BR,
  'portuguese (brazil)': PT_BR,
  en: EN,
  eng: EN,
  english: EN,
  fr: FR,
  fra: FR,
  fre: FR,
  french: FR,
  de: DE,
  deu: DE,
  ger: DE,
  german: DE,
  it: IT,
  ita: IT,
  italian: IT,
  ja: JA,
  jpn: JA,
  japanese: JA,
  ko: KO,
  kor: KO,
  korean: KO,
  ar: AR,
  ara: AR,
  arabic: AR,
  ru: RU,
  rus: RU,
  russian: RU,
  zh: ZH,
  zho: ZH,
  chi: ZH,
  chinese: ZH,
  'zh-tw': ZH_TW,
  zht: ZH_TW,
  id: ID,
  ind: ID,
  indonesian: ID,
  tr: TR,
  tur: TR,
  turkish: TR,
  vi: VI,
  vie: VI,
  vietnamese: VI,
  pl: PL,
  pol: PL,
  polish: PL,
  th: TH,
  tha: TH,
  thai: TH,
}

/**
 * Normalizes a raw provider subtitle language string into a canonical BCP-47
 * code and native human-readable label.
 *
 * @param raw - Raw language string from an upstream subtitle provider
 * @returns Canonical `{ code, label }` pair, or trimmed lowercase fallback
 */
export const normalizeSubtitleLanguage = (
  raw: string
): NormalizedSubtitleLanguage => {
  const trimmed = raw.trim()
  const key = trimmed.toLowerCase()
  return SUBTITLE_LANGUAGE_MAP[key] ?? { code: key, label: trimmed }
}

/**
 * Resolves audio language and subtitle delivery metadata for a playback source.
 *
 * @param provider - Upstream provider key (`jkanime`, `sun`, `hop`, `bee`, …)
 * @param audio - Audio group (`sub` or `dub`)
 * @param hasExternalSubtitles - Whether the episode has external softsub tracks
 * @returns Resolved language and subtitle delivery metadata
 */
export const resolveSourceLanguageMetadata = (
  provider: string,
  audio: 'sub' | 'dub',
  hasExternalSubtitles: boolean
): SourceLanguageMetadata => {
  if (provider.toLowerCase() === 'jkanime') {
    return {
      audioLanguage: 'ja',
      subtitleType: 'hardsub',
      hardsubLanguage: 'es',
      hasSubtitles: true,
    }
  }
  const subtitleType: SubtitleType = hasExternalSubtitles ? 'softsub' : 'none'
  return {
    audioLanguage: audio === 'dub' ? 'en' : 'ja',
    subtitleType,
    hardsubLanguage: null,
    hasSubtitles: hasExternalSubtitles,
  }
}
