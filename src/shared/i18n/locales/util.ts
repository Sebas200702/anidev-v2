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
  {
    tag: 'pt-BR',
    prefix: 'pt',
    label: 'Português (Brasil)',
    dir: 'ltr',
    status: 'beta',
  },
  {
    tag: 'fr',
    prefix: 'fr',
    label: 'Français',
    dir: 'ltr',
    status: 'beta',
  },
  {
    tag: 'id',
    prefix: 'id',
    label: 'Bahasa Indonesia',
    dir: 'ltr',
    status: 'beta',
  },
  {
    tag: 'de',
    prefix: 'de',
    label: 'Deutsch',
    dir: 'ltr',
    status: 'beta',
  },
  {
    tag: 'it',
    prefix: 'it',
    label: 'Italiano',
    dir: 'ltr',
    status: 'beta',
  },
  {
    tag: 'ja',
    prefix: 'ja',
    label: '日本語',
    dir: 'ltr',
    status: 'beta',
  },
]

/** Registry entry of a language; the default one when unknown. */
export const localeInfo = (locale: Locale | undefined): LocaleInfo =>
  LOCALES.find(({ tag }) => tag === locale) ?? LOCALES[0]

/** Whether the interface is drawn from a dictionary, not the English source. */
export const isTranslated = (
  locale: Locale | undefined
): locale is Exclude<Locale, 'en'> => !!locale && locale !== DEFAULT_LOCALE

/** The `Intl` tag of a page language; `english` picks the English variant. */
export const intlTag = (
  locale: Locale | undefined,
  english = 'en-US'
): string => (isTranslated(locale) ? locale : english)
