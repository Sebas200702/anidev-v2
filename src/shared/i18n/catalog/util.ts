/**
 * Closed catalog values (genres, statuses, seasons...) in the page language.
 *
 * @module shared/i18n/catalog/util
 * @remarks
 * The database, the cache and search URLs keep the English value; only what is
 * drawn goes through here. A value without an entry shows as stored.
 */
import type { Locale } from '@shared/i18n/locales'
import type { CatalogDictionary } from './label'
import { GENRES_ES } from './genres.es'
import { MISC_ES } from './misc.es'
import { ROLES_ES } from './roles.es'
import { TERMS_ES } from './terms.es'

export * from './label'

const DICTIONARIES: Record<Locale, CatalogDictionary> = {
  en: {},
  'es-419': { ...ROLES_ES, ...MISC_ES, ...GENRES_ES, ...TERMS_ES },
}

/** Every closed value of a language; empty for English. */
export const catalogDictionary = (
  locale: Locale | undefined
): CatalogDictionary => DICTIONARIES[locale ?? 'en']
