import { defineMessages } from '@shared/i18n/messages'
import { quickSearchGerman } from './messages.de'
import { quickSearchEnglish } from './messages.en'
import { quickSearchFrench } from './messages.fr'
import { quickSearchIndonesian } from './messages.id'
import { quickSearchItalian } from './messages.it'
import { quickSearchJapanese } from './messages.ja'
import { quickSearchSpanish } from './messages.es'
import { quickSearchPortuguese } from './messages.pt'

export const quickSearchMessages = defineMessages(quickSearchEnglish, {
  'es-419': quickSearchSpanish,
  'pt-BR': quickSearchPortuguese,
  fr: quickSearchFrench,
  id: quickSearchIndonesian,
  de: quickSearchGerman,
  it: quickSearchItalian,
  ja: quickSearchJapanese,
})
