/**
 * Dates and catalog values in the page language.
 *
 * @module shared/i18n/format/util
 * @remarks
 * Services build these labels in English (and may cache them that way), so
 * they are translated when drawn. Only pass closed values, never names.
 */
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

/** `Apr 1998`, `abr 1998`; dates are stored in UTC. */
export const formatMonthYear = (locale: Locale, date: Date): string => {
  const month = date.toLocaleDateString(locale === 'en' ? 'en-US' : locale, {
    timeZone: 'UTC',
    month: 'short',
  })
  return `${month.replace('.', '')} ${date.getUTCFullYear()}`
}

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const MONTH_YEAR = new RegExp(`\\b(${MONTHS.join('|')}) (\\d{4})\\b`, 'g')
const SEASON_YEAR = /^(winter|spring|summer|fall) (\d{4})$/i

const PHRASES: [RegExp, string][] = [
  [/\(day TBA\)$/, '(día por confirmar)'],
  [/\(date TBA\)$/, '(fecha por confirmar)'],
  [/– present$/, '– hoy'],
  [/ per ep$/, ' por ep.'],
  [/^(\d+) episodes$/, '$1 episodios'],
  [/^(\d+) volumes$/, '$1 volúmenes'],
]

const localizePart = (locale: Locale, part: string): string => {
  const dictionary = catalogDictionary(locale)
  const season = SEASON_YEAR.exec(part)
  if (season) return `${catalogLabel(dictionary, season[1])} ${season[2]}`
  const dated = part.replace(MONTH_YEAR, (_, month: string, year: string) =>
    formatMonthYear(
      locale,
      new Date(Date.UTC(Number(year), MONTHS.indexOf(month)))
    )
  )
  return PHRASES.reduce(
    (text, [pattern, spanish]) => text.replace(pattern, spanish),
    catalogLabel(dictionary, dated)
  )
}

/** A status, format, season, date range or a ` · ` list of them. */
export const localizeValue = (
  locale: Locale | undefined,
  value: string
): string =>
  !locale || locale === 'en'
    ? value
    : value
        .split(' · ')
        .map((part) => localizePart(locale, part))
        .join(' · ')

const FALLBACKS = new Set(['Unknown', 'Unknown Title', 'Unknown Artist'])

/** A mapper's stand-in for a missing value; real names pass untouched. */
export const localizeUnknown = (
  locale: Locale | undefined,
  value: string
): string => (FALLBACKS.has(value) ? translator(locale)(value) : value)

let regionCodes: Map<string, string> | undefined

const codesByName = (): Map<string, string> => {
  const english = new Intl.DisplayNames(['en'], { type: 'region' })
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
  return new Map(
    letters.flatMap((a) =>
      letters.map((b) => [english.of(a + b) ?? a + b, a + b] as const)
    )
  )
}

/** A country drawn by its English name; anything else as given. */
export const localizeCountry = (
  locale: Locale | undefined,
  name: string
): string => {
  if (!locale || locale === 'en') return name
  regionCodes ??= codesByName()
  const code = regionCodes.get(name)
  return code
    ? (new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? name)
    : name
}
