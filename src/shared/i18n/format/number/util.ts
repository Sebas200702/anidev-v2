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

interface Style {
  group: string
  decimal: string
  compact: Record<string, string>
}

const STYLES: Partial<Record<Locale, Style>> = {
  'pt-BR': {
    group: '.',
    decimal: ',',
    compact: { K: '\u00a0mil', M: '\u00a0mi', B: '\u00a0bi' },
  },
  fr: {
    group: '\u202f',
    decimal: ',',
    compact: { K: '\u00a0k', M: '\u00a0M', B: '\u00a0Md' },
  },
  id: {
    group: '.',
    decimal: ',',
    compact: { K: '\u00a0rb', M: '\u00a0jt', B: '\u00a0M' },
  },
  de: {
    group: '.',
    decimal: ',',
    compact: { K: '\u00a0Tsd.', M: '\u00a0Mio.', B: '\u00a0Mrd.' },
  },
  it: {
    group: '.',
    decimal: ',',
    compact: { K: '\u00a0k', M: '\u00a0Mln', B: '\u00a0Mrd' },
  },
  ja: {
    group: ',',
    decimal: '.',
    compact: { K: 'K', M: 'M', B: 'B' },
  },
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
  const style = locale && STYLES[locale]
  const match = style && NUMERIC.exec(text)
  if (!style || !match) return text
  const [, whole, decimals = '', compact, suffix = ''] = match
  const fraction = decimals.replace('.', style.decimal)
  return `${whole.replaceAll(',', style.group)}${fraction}${style.compact[compact] ?? ''}${suffix}`
}

/** A count with thousands separators: `29,826`, `29.826` in pt-BR. */
export const groupNumber = (
  locale: Locale | undefined,
  value: number
): string => localizeNumber(locale, value.toLocaleString('en-US'))
