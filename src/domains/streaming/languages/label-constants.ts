/**
 * Label-aware overrides and native-label fallbacks for language codes.
 * Re-exported from `./constants`.
 *
 * @module domains/streaming/languages/label-constants
 */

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
  uk: 'Українська',
  ro: 'Română',
  hu: 'Magyar',
  bg: 'Български',
  el: 'Ελληνικά',
  hi: 'हिन्दी',
  fa: 'فارسی',
  ca: 'Català',
  he: 'עברית',
  cs: 'Čeština',
  ms: 'Bahasa Melayu',
  fil: 'Filipino',
}
