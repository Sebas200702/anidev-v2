/**
 * @module shared/components/info-card/text
 * @remarks Groups keep English labels (code filters and picks icons by them);
 * this translates the drawn copy. Values are translated only for fields that
 * hold closed catalog data, never for names or titles.
 */
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import { localizeValue } from '@shared/i18n/format'
import type { Locale } from '@shared/i18n/locales'
import { labelOf } from '@shared/i18n/messages'
import { translator } from '@shared/i18n/translate'
import { fieldMessages } from './messages'

const VALUE_FIELDS = new Set(
  'Type Status Season Rating Source Aired Published Episodes Chapters'
    .split(' ')
    .concat('Latest chapter')
)
const WORD_FIELDS = new Set(['Genres', 'Themes', 'Demographic'])

export const infoText = (locale: Locale | undefined) => {
  const t = fieldMessages(locale ?? 'en')
  const catalog = catalogDictionary(locale)
  return {
    t,
    label: (label: string) => {
      const own = labelOf(t, label)
      return own === label ? translator(locale)(label) : own
    },
    value: (field: string, value: string) =>
      VALUE_FIELDS.has(field) ? localizeValue(locale, value) : value,
    word: (field: string | undefined, word: string) =>
      field && WORD_FIELDS.has(field) ? catalogLabel(catalog, word) : word,
  }
}
