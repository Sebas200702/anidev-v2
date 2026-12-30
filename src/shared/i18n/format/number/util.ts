/**
 * Numbers as the page language writes them. Browser-safe: no dictionaries.
 *
 * @module shared/i18n/format/number/util
 * @remarks
 * Services and caches keep numbers in English (`29,826`, `8.40`, `1.2K`), so
 * they are rewritten when drawn. `en` and `es-419` get the input back.
 * Apply once per value: `1,204` becomes `1.204`, which reads as a decimal.
 */
import type { Locale } from '@shared/i18n/locales'

// Only a whole numeric text matches, so names and dates pass untouched.
const NUMERIC = /^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?([KMB]?)(\+|×| [kKM]?B)?$/

const COMPACT: Record<string, string> = {
  K: '\u00a0mil',
  M: '\u00a0mi',
  B: '\u00a0bi',
}

/**
 * A number, or a text made only of one, in the page language.
 *
 * @example
 * localizeNumber('pt-BR', '29,826') // '29.826'
 * localizeNumber('pt-BR', 8.4) // '8,4'
 */
export const localizeNumber = (
  locale: Locale | undefined,
  value: string | number
): string => {
  const text = String(value)
  if (locale !== 'pt-BR') return text
  const match = NUMERIC.exec(text)
  if (!match) return text
  const [, whole, decimals = '', compact, suffix = ''] = match
  const fraction = decimals.replace('.', ',')
  return `${whole.replaceAll(',', '.')}${fraction}${COMPACT[compact] ?? ''}${suffix}`
}

/** A count with thousands separators: `29,826`, or `29.826` in pt-BR. */
export const groupNumber = (
  locale: Locale | undefined,
  value: number
): string => localizeNumber(locale, value.toLocaleString('en-US'))
