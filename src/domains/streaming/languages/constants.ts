/**
 * Raw-value → canonical-code table and fixed native-label fallbacks.
 *
 * @module domains/streaming/languages/constants
 * @remarks
 * Mirrors the scraper's canonical table (`canonicalizeLanguage`) as a defense
 * for rows written before it existed. Keys are lowercase. Miruro truncations
 * without a label resolve to their majority meaning: `po` → `pt`,
 * `sp` → `es`, `ma` → `ms`; the label-aware overrides live in `LABEL_OVERRIDES`.
 */

/** Lowercase raw value → canonical BCP-47 code. */
export const LANGUAGE_CODE_MAP: Readonly<Record<string, string>> = {
  es: 'es',
  sp: 'es',
  spa: 'es',
  spanish: 'es',
  español: 'es',
  'es-es': 'es',
  'es-419': 'es-419',
  'es-mx': 'es-419',
  'es-la': 'es-419',
  'spanish (latin america)': 'es-419',
  pt: 'pt',
  po: 'pt',
  por: 'pt',
  portuguese: 'pt',
  pob: 'pt-BR',
  'pt-br': 'pt-BR',
  'portuguese (brazil)': 'pt-BR',
  en: 'en',
  eng: 'en',
  english: 'en',
  fr: 'fr',
  fra: 'fr',
  fre: 'fr',
  french: 'fr',
  de: 'de',
  deu: 'de',
  ger: 'de',
  ge: 'de',
  german: 'de',
  it: 'it',
  ita: 'it',
  italian: 'it',
  ja: 'ja',
  jpn: 'ja',
  japanese: 'ja',
  ko: 'ko',
  kor: 'ko',
  korean: 'ko',
  ar: 'ar',
  ara: 'ar',
  arabic: 'ar',
  ru: 'ru',
  rus: 'ru',
  russian: 'ru',
  zh: 'zh-Hans',
  zho: 'zh-Hans',
  chi: 'zh-Hans',
  ch: 'zh-Hans',
  chinese: 'zh-Hans',
  'zh-hans': 'zh-Hans',
  'zh-cn': 'zh-Hans',
  'zh-hant': 'zh-Hant',
  'zh-tw': 'zh-Hant',
  zht: 'zh-Hant',
  id: 'id',
  in: 'id',
  ind: 'id',
  indonesian: 'id',
  tr: 'tr',
  tu: 'tr',
  tur: 'tr',
  turkish: 'tr',
  vi: 'vi',
  vie: 'vi',
  vietnamese: 'vi',
  pl: 'pl',
  pol: 'pl',
  polish: 'pl',
  th: 'th',
  tha: 'th',
  thai: 'th',
  nl: 'nl',
  du: 'nl',
  nld: 'nl',
  dut: 'nl',
  dutch: 'nl',
  gr: 'el',
  cz: 'cs',
  // Miruro `sun` prefix of "Malay"; there is no ISO 639-1 `ma` to clash with.
  ma: 'ms',
}

/** Label hints that disambiguate a truncated Miruro code. */
export const LABEL_OVERRIDES: ReadonlyArray<{
  raw: string
  hint: RegExp
  code: string
}> = [
  { raw: 'po', hint: /pol/i, code: 'pl' },
  { raw: 'po', hint: /bra[sz]il|pt-?br/i, code: 'pt-BR' },
  { raw: 'po', hint: /por/i, code: 'pt' },
  { raw: 'sp', hint: /latin|latam|419/i, code: 'es-419' },
  { raw: 'sp', hint: /europ|castil|spain|espa/i, code: 'es' },
  {
    raw: 'ch',
    hint: /tradition|hant|taiwan|cantonese|hong ?kong|繁/i,
    code: 'zh-Hant',
  },
  { raw: 'ma', hint: /malay|melayu/i, code: 'ms' },
  { raw: 'mi', hint: /english/i, code: 'en' },
  { raw: 'pi', hint: /pilipino|filipino|tagalog/i, code: 'fil' },
]

/** Fixed native labels used when `Intl.DisplayNames` cannot resolve a code. */
export const FALLBACK_LABELS: Readonly<Record<string, string>> = {
  es: 'Español',
  'es-419': 'Español (Latinoamérica)',
  pt: 'Português',
  'pt-BR': 'Português (Brasil)',
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  ja: '日本語',
  ko: '한국어',
  ar: 'العربية',
  ru: 'Русский',
  'zh-Hans': '中文 (简体)',
  'zh-Hant': '中文 (繁體)',
  id: 'Bahasa Indonesia',
  tr: 'Türkçe',
  vi: 'Tiếng Việt',
  pl: 'Polski',
  th: 'ไทย',
  nl: 'Nederlands',
}
