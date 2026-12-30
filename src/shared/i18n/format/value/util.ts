/**
 * Dates and catalog values, given the dictionary: safe for browser code.
 *
 * @module shared/i18n/format/value/util
 */
import {
  type CatalogDictionary,
  catalogLabel,
} from '@shared/i18n/catalog/label'
import { isTranslated, type Locale } from '@shared/i18n/locales'
import { localizePhrases } from './phrases'

/** `Apr 1998`, `abr 1998`; dates are stored in UTC. */
export const formatMonthYear = (locale: Locale, date: Date): string => {
  const month = date.toLocaleDateString(locale === 'en' ? 'en-US' : locale, {
    timeZone: 'UTC',
    month: 'short',
  })
  return `${month.replace('.', '')} ${date.getUTCFullYear()}`
}

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const MONTH_YEAR = new RegExp(
  String.raw`\b(${MONTHS.join('|')}) (\d{4})\b`,
  'g'
)
const SEASON_YEAR = /^(winter|spring|summer|fall) (\d{4})$/i

const localizePart = (
  locale: Exclude<Locale, 'en'>,
  part: string,
  dictionary: CatalogDictionary
): string => {
  const season = SEASON_YEAR.exec(part)
  if (season) return `${catalogLabel(dictionary, season[1])} ${season[2]}`
  const dated = part.replace(MONTH_YEAR, (_, month: string, year: string) =>
    formatMonthYear(
      locale,
      new Date(Date.UTC(Number(year), MONTHS.indexOf(month)))
    )
  )
  return localizePhrases(locale, catalogLabel(dictionary, dated))
}

/**
 * A status, format, season, date range or a ` · ` list of them.
 *
 * @param dictionary - From `catalogDictionary` or the one the page embeds
 */
export const localizeValueWith = (
  locale: Locale | undefined,
  value: string,
  dictionary: CatalogDictionary
): string =>
  !isTranslated(locale)
    ? value
    : value
        .split(' · ')
        .map((part) => localizePart(locale, part, dictionary))
        .join(' · ')
