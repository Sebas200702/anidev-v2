/**
 * @module shared/i18n/catalog/roles
 */
import type { Locale } from '@shared/i18n/locales'
import { catalogLabel } from './label'
import ROLES_ALL_ES from './roles-all.es.json'
import { catalogDictionary } from './util'

// Kept out of `catalogDictionary`: islands import it and must not ship these.
const ALL_ROLES: Partial<Record<Locale, Record<string, string>>> = {
  'es-419': ROLES_ALL_ES,
}

const roleLabel = (locale: Locale | undefined, name: string): string => {
  const label = catalogLabel(catalogDictionary(locale), name)
  if (label !== name) return label
  return ALL_ROLES[locale ?? 'en']?.[name.toLowerCase()] ?? name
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
      const [, name, detail = ''] =
        /^(.*?)(\s*\(.*|\s+\+\d+)?$/.exec(part) ?? []
      return `${roleLabel(locale, name)}${detail}`
    })
    .join(', ')
