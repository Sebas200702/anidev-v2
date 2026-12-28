import { readMessages } from '@shared/i18n/client'
import { catalogLabel } from '@shared/i18n/catalog/label'
import { quickSearchEnglish } from './messages.en'

/** Quick search text in the page language, for its client code. */
export const qsText = () => readMessages('quick-search', quickSearchEnglish)

/** A genre, status or season in the page language. */
export const qsCatalog = (value: string) =>
  catalogLabel(readMessages('catalog', {}), value)
