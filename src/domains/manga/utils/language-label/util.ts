/**
 * Human names of the chapter languages.
 *
 * @module domains/manga/utils/language-label/util
 */

/** Names shown to readers; unknown codes show the code. */
const LANGUAGE_NAMES: Record<string, string> = {
  es: 'Español',
  en: 'English',
  pt: 'Português',
  fr: 'Français',
  it: 'Italiano',
  de: 'Deutsch',
  ja: '日本語',
  id: 'Indonesia',
  'es-419': 'Español (LATAM)',
  'pt-BR': 'Português (BR)',
}

/** Display name of a language code; regional codes fall back to the base. */
export const languageLabel = (code: string): string =>
  LANGUAGE_NAMES[code] ??
  LANGUAGE_NAMES[code.split('-')[0] ?? ''] ??
  code.toUpperCase()
