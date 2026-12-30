/**
 * The languages AniDev lets the person choose from.
 *
 * @module domains/settings/utils/languages/util
 * @remarks
 * Every language preference of the page offers these, in this order.
 */

export const LANGUAGES = [
  { tag: 'es-419', label: 'Español (Latinoamérica)' },
  { tag: 'es', label: 'Español (España)' },
  { tag: 'en', label: 'English' },
  { tag: 'ja', label: '日本語' },
  { tag: 'pt-BR', label: 'Português (Brasil)' },
  { tag: 'fr', label: 'Français' },
  { tag: 'de', label: 'Deutsch' },
  { tag: 'it', label: 'Italiano' },
  { tag: 'id', label: 'Bahasa Indonesia' },
] as const

export const LANGUAGE_TAGS: readonly string[] = LANGUAGES.map(({ tag }) => tag)

/** What applies while nothing is chosen. */
export const DEFAULT_PREFERRED_LANGUAGE = 'es-419'
export const DEFAULT_FALLBACK_LANGUAGE = 'en'
