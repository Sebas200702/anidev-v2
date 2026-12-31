/**
 * Dates and catalog values in the page language.
 *
 * @module shared/i18n/format/util
 * @remarks
 * Services build these labels in English (and may cache them that way), so
 * they are translated when drawn. Only pass closed values, never names.
 */
import { catalogDictionary } from '@shared/i18n/catalog'
import { localizeValueWith } from './value'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

export * from './number'
export { formatMonthYear, localizeValueWith } from './value'

/** A status, format, season, date range or a ` · ` list of them. */
export const localizeValue = (
  locale: Locale | undefined,
  value: string
): string => localizeValueWith(locale, value, catalogDictionary(locale))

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
