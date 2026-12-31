import type { Words } from '@search/utils/localize-row'
import { readMessages, pageLocale } from '@shared/i18n/client'
import { clientText } from '@shared/i18n/translate/client'
import { catalogLabel } from '@shared/i18n/catalog/label'
import { quickSearchEnglish } from './messages.en'
import { localizeNumber } from '@shared/i18n/format/number'

/** Quick search text in the page language, for its client code. */
export const qsText = () => readMessages('quick-search', quickSearchEnglish)

/** A genre, status or season in the page language. */
export const qsCatalog = (value: string) =>
  catalogLabel(readMessages('catalog', {}), value)

/** Lookups of the row and fact localizers. */
export const qsWords = (): Words => ({
  text: clientText,
  value: qsCatalog,
  number: (english) => localizeNumber(pageLocale(), english),
})
