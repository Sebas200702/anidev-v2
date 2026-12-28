/**
 * @module shared/i18n/catalog/roles
 */
import type { Locale } from '@shared/i18n/locales'
import { catalogLabel } from './label'
import { catalogDictionary } from './util'

/** `Director, Storyboard` or `Theme Song Performance (OP)`. */
export const localizeRole = (
  locale: Locale | undefined,
  role: string
): string =>
  role
    .split(', ')
    .map((part) => {
      const [, name, detail = ''] = /^(.*?)( \(.*\))?$/.exec(part) ?? []
      return `${catalogLabel(catalogDictionary(locale), name)}${detail}`
    })
    .join(', ')
