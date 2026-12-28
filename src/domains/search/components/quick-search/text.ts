import { readMessages } from '@shared/i18n/client'
import { quickSearchEnglish } from './messages.en'

/** Quick search text in the page language, for its client code. */
export const qsText = () => readMessages('quick-search', quickSearchEnglish)
