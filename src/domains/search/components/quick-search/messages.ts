import { defineMessages } from '@shared/i18n/messages'
import { quickSearchEnglish } from './messages.en'
import { quickSearchSpanish } from './messages.es'
import { quickSearchPortuguese } from './messages.pt'

export const quickSearchMessages = defineMessages(quickSearchEnglish, {
  'es-419': quickSearchSpanish,
  'pt-BR': quickSearchPortuguese,
})
