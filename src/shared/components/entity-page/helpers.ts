/**
 * Pure helpers of the shared entity-page charts.
 *
 * @module shared/components/entity-page/helpers
 */
import { translator } from '@shared/i18n/translate'
import type { Locale } from '@shared/i18n/locales'
import type { TablerIcon } from '@tabler/icons-react'
import { ENTITY_INFO_FALLBACK_ICON, ENTITY_INFO_ICONS } from './constants'
import type { EntityBar } from './types'

const MIN_VISIBLE_PERCENT = 2

const getMax = (bars: EntityBar[]): number =>
  Math.max(0, ...bars.map(({ value }) => value))

const toPercent = (value: number, max: number): number => {
  if (value <= 0 || max <= 0) return 0
  return Math.max(MIN_VISIBLE_PERCENT, Math.round((value / max) * 100))
}

/**
 * Bar widths for a ranked list: the largest value is 100%, a non-zero value
 * never drops under a visible sliver and zero stays empty.
 *
 * @param bars - Labelled values
 * @returns One whole percentage per bar, in the same order
 */
export const getBarWidths = (bars: EntityBar[]): number[] => {
  const max = getMax(bars)
  return bars.map(({ value }) => toPercent(value, max))
}

/** Column heights use the same scale as {@link getBarWidths}. */
export const getBarHeights = getBarWidths

/**
 * One-line text summary of a column chart for its accessible name.
 *
 * @param bars - Labelled values
 * @param unit - What one unit counts (`anime`)
 * @param locale - Language of the line; English without one
 * @returns `Peak 14 anime in 2017`, or an empty string without data
 */
export const getChartSummary = (
  bars: EntityBar[],
  unit: string,
  locale?: Locale
): string => {
  const max = getMax(bars)
  const peak = bars.find(({ value }) => value === max)
  if (!peak || max <= 0) return ''
  const t = translator(locale)
  const count = max.toLocaleString(locale === 'es-419' ? locale : 'en-US')
  return t('Peak {count} {unit} in {label}', {
    count,
    unit: t(unit),
    label: peak.label,
  })
}

/**
 * Glyph for an information row label.
 *
 * @param label - Row label (`Blood type`, `Voice roles`…)
 * @returns The glyph of the first known word the label contains, or the
 * generic info glyph, so a row never renders without an icon
 */
export const getInfoRowIcon = (label: string): TablerIcon => {
  const lowered = label.toLowerCase()
  const match = ENTITY_INFO_ICONS.find(([word]) => lowered.includes(word))
  return match?.[1] ?? ENTITY_INFO_FALLBACK_ICON
}
