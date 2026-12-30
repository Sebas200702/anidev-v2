/**
 * The registry of interface languages: routes, `<html lang>`, indexing and the
 * switcher all read it.
 *
 * @module shared/i18n/locales/util
 */
import type { Locale, LocaleInfo } from './types'

export const DEFAULT_LOCALE: Locale = 'en'

export const LOCALES: readonly LocaleInfo[] = [
  { tag: 'en', prefix: '', label: 'English', dir: 'ltr', status: 'ready' },
  {
    tag: 'es-419',
    prefix: 'es',
    label: 'Español (Latinoamérica)',
    dir: 'ltr',
    status: 'beta',
  },
]

/** Registry entry of a language; the default one when unknown. */
export const localeInfo = (locale: Locale | undefined): LocaleInfo =>
  LOCALES.find(({ tag }) => tag === locale) ?? LOCALES[0]
