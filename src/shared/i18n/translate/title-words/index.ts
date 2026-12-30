/**
 * The words of entity page titles, per language.
 *
 * @module shared/i18n/translate/title-words
 */
import type { Locale } from '@shared/i18n/locales'
import { TITLE_WORDS_DE } from './de'
import { TITLE_WORDS_ES } from './es'
import { TITLE_WORDS_FR } from './fr'
import { TITLE_WORDS_ID } from './id'
import { TITLE_WORDS_IT } from './it'
import { TITLE_WORDS_JA } from './ja'
import { TITLE_WORDS_PT } from './pt'
import type { TitleWords } from './types'

export const TITLE_WORDS: Record<Exclude<Locale, 'en'>, TitleWords> = {
  'es-419': TITLE_WORDS_ES,
  'pt-BR': TITLE_WORDS_PT,
  fr: TITLE_WORDS_FR,
  id: TITLE_WORDS_ID,
  de: TITLE_WORDS_DE,
  it: TITLE_WORDS_IT,
  ja: TITLE_WORDS_JA,
}
