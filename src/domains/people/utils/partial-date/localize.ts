/**
 * Redraws the English date texts of services and mappers in the page language.
 *
 * @module domains/people/utils/partial-date/localize
 * @remarks
 * Those texts may be cached, so they are translated when drawn. A text that is
 * not one of the known date shapes comes back unchanged.
 */
import { isTranslated, type Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

const DATE = /^([A-Za-z]{3,9})\.? (?:(\d{1,2})(?:, (\d{4}))?|(\d{4}))$/
const OPEN_RANGE = /^(Since|Until) (\d{4})$/
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')

/**
 * @param text - `January 21, 1980`, `Dec 25`, `Apr 1998`, `Since 2005`
 *
 * @example
 * ```ts
 * localizeDateText('es-419', 'December 25') // '25 de diciembre'
 * ```
 */
export const localizeDateText = (
  locale: Locale | undefined,
  text: string
): string => {
  if (!isTranslated(locale)) return text
  const range = OPEN_RANGE.exec(text)
  if (range) {
    const t = translator(locale)
    const year = range[2]
    return range[1] === 'Since'
      ? t('Since {year}', { year })
      : t('Until {year}', { year })
  }
  const [, name, day, dayYear, monthYear] = DATE.exec(text) ?? []
  const month = MONTHS.indexOf(name?.slice(0, 3).toLowerCase() ?? '')
  if (month < 0) return text
  const year = dayYear ?? monthYear
  // A leap year keeps a yearless February 29 valid.
  const date = new Date(Date.UTC(Number(year ?? 2000), month, Number(day ?? 1)))
  return date.toLocaleDateString(locale, {
    year: year ? 'numeric' : undefined,
    // `May` is both forms; `may` alone reads as English.
    month: name.length > 3 || name === 'May' ? 'long' : 'short',
    day: day ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
}
