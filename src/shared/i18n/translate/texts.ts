/**
 * Every language's interface dictionary.
 *
 * @module shared/i18n/translate/texts
 */
import type { Locale } from '@shared/i18n/locales'
import { spanishTexts } from './es'
import { germanTexts } from './de'
import { frenchTexts } from './fr'
import { indonesianTexts } from './id'
import { italianTexts } from './it'
import { japaneseTexts } from './ja'
import { portugueseTexts } from './pt'

export const TEXTS: Record<Exclude<Locale, 'en'>, Record<string, string>> = {
  'es-419': spanishTexts,
  'pt-BR': portugueseTexts,
  fr: frenchTexts,
  id: indonesianTexts,
  de: germanTexts,
  it: italianTexts,
  ja: japaneseTexts,
}
