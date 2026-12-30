/**
 * Constants of the episode page blocks mapper.
 *
 * @module domains/anime/mappers/episode-page-blocks/constants
 */

import type { Locale } from '@shared/i18n/locales'

/** `20 Oct 2023`, in UTC so the server and the date column agree. */
const airedDateFormat = (language: string): Intl.DateTimeFormat =>
  new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

export const AIRED_DATE_FORMATS: Record<Locale, Intl.DateTimeFormat> = {
  en: airedDateFormat('en-GB'),
  'es-419': airedDateFormat('es-419'),
  'pt-BR': airedDateFormat('pt-BR'),
  fr: airedDateFormat('fr'),
  id: airedDateFormat('id'),
  de: airedDateFormat('de'),
  it: airedDateFormat('it'),
  ja: airedDateFormat('ja'),
}
