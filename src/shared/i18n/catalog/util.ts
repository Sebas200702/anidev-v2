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
import { GENRES_FR } from './genres.fr'
import { MISC_FR } from './misc.fr'
import { ROLES_FR } from './roles.fr'
import { TERMS_FR } from './terms.fr'
import { GENRES_DE } from './genres.de'
import { MISC_DE } from './misc.de'
import { ROLES_DE } from './roles.de'
import { TERMS_DE } from './terms.de'
import { GENRES_ID } from './genres.id'
import { MISC_ID } from './misc.id'
import { ROLES_ID } from './roles.id'
import { TERMS_ID } from './terms.id'
import { GENRES_IT } from './genres.it'
import { MISC_IT } from './misc.it'
import { ROLES_IT } from './roles.it'
import { TERMS_IT } from './terms.it'
import { GENRES_JA } from './genres.ja'
import { MISC_JA } from './misc.ja'
import { ROLES_JA } from './roles.ja'
import { TERMS_JA } from './terms.ja'
import { GENRES_PT } from './genres.pt'
import { MISC_PT } from './misc.pt'
import { ROLES_PT } from './roles.pt'
import { TERMS_PT } from './terms.pt'
import { TERMS_ES } from './terms.es'

export * from './label'

const DICTIONARIES: Record<Locale, CatalogDictionary> = {
  en: {},
  'es-419': { ...ROLES_ES, ...MISC_ES, ...GENRES_ES, ...TERMS_ES },
  'pt-BR': { ...ROLES_PT, ...MISC_PT, ...GENRES_PT, ...TERMS_PT },
  fr: { ...ROLES_FR, ...MISC_FR, ...GENRES_FR, ...TERMS_FR },
  id: { ...ROLES_ID, ...MISC_ID, ...GENRES_ID, ...TERMS_ID },
  de: { ...ROLES_DE, ...MISC_DE, ...GENRES_DE, ...TERMS_DE },
  it: { ...ROLES_IT, ...MISC_IT, ...GENRES_IT, ...TERMS_IT },
  ja: { ...ROLES_JA, ...MISC_JA, ...GENRES_JA, ...TERMS_JA },
}

/** Every closed value of a language; empty for English. */
export const catalogDictionary = (
  locale: Locale | undefined
): CatalogDictionary => DICTIONARIES[locale ?? 'en']
