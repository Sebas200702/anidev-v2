/**
 * @module shared/i18n/catalog/roles
 */
import type { Locale } from '@shared/i18n/locales'
import { catalogLabel } from './label'
import ROLES_ALL_ES from './roles-all.es.json'
import ROLES_ALL_FR from './roles-all.fr.json'
import ROLES_ALL_DE from './roles-all.de.json'
import ROLES_ALL_ID from './roles-all.id.json'
import ROLES_ALL_IT from './roles-all.it.json'
import ROLES_ALL_JA from './roles-all.ja.json'
import ROLES_ALL_PT from './roles-all.pt.json'
import { catalogDictionary } from './util'

// Kept out of `catalogDictionary`: islands import it and must not ship these.
const ALL_ROLES: Partial<Record<Locale, Record<string, string>>> = {
  'es-419': ROLES_ALL_ES,
  'pt-BR': ROLES_ALL_PT,
  fr: ROLES_ALL_FR,
  id: ROLES_ALL_ID,
  de: ROLES_ALL_DE,
  it: ROLES_ALL_IT,
  ja: ROLES_ALL_JA,
}

const roleLabel = (locale: Locale | undefined, name: string): string => {
  const label = catalogLabel(catalogDictionary(locale), name)
  if (label !== name) return label
  return ALL_ROLES[locale ?? 'en']?.[name.toLowerCase()] ?? name
}

/** Where `(OP)` or `+2` begins; the whole length when there is neither. */
const detailStart = (part: string): number => {
  const paren = part.indexOf('(')
  if (paren >= 0) return paren
  const plus = part.lastIndexOf(' +')
  return plus >= 0 && /^\d+$/.test(part.slice(plus + 2)) ? plus : part.length
}

/** `Director, Storyboard` or `Theme Song Performance (OP)`. */
export const localizeRole = (
  locale: Locale | undefined,
  role: string
): string =>
  role
    .split(/, (?![^()]*\))/)
    .map((raw) => {
      const part = raw.trim()
      const name = part.slice(0, detailStart(part)).trimEnd()
      return `${roleLabel(locale, name)}${part.slice(name.length)}`
    })
    .join(', ')
