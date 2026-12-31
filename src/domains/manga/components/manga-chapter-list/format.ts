/**
 * Release date label shared by the server rows and the hydration script.
 *
 * @module domains/manga/components/manga-chapter-list/format
 */

import type { Locale } from '@shared/i18n/locales'

const dateFormat = (language: string): Intl.DateTimeFormat =>
  new Intl.DateTimeFormat(language, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

const DATE_FORMATS: Record<Locale, Intl.DateTimeFormat> = {
  en: dateFormat('en-US'),
  'es-419': dateFormat('es-419'),
  'pt-BR': dateFormat('pt-BR'),
  fr: dateFormat('fr'),
  id: dateFormat('id'),
  de: dateFormat('de'),
  it: dateFormat('it'),
  ja: dateFormat('ja'),
}

/**
 * `2018-12-03` → `Dec 3, 2018`, identical on server and client (UTC, fixed
 * locale) so a hydrated row never differs from the server one.
 *
 * @param isoDay - `YYYY-MM-DD`
 * @returns The label, or `undefined` for an unparsable value
 */
export const formatChapterDate = (
  isoDay: string,
  locale: Locale = 'en'
): string | undefined => {
  const date = new Date(`${isoDay}T00:00:00Z`)
  return Number.isNaN(date.getTime())
    ? undefined
    : DATE_FORMATS[locale].format(date)
}
