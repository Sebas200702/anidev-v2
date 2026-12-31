/**
 * Pure scale maths of the decade chart: ticks, heights, shares, labels.
 *
 * @module domains/people/components/decade-chart/scale
 */
import { isTranslated, type Locale } from '@shared/i18n/locales'
import type { ChartTick, DecadeBar } from './types'
import { translator } from '@shared/i18n/translate'
import { groupNumber } from '@shared/i18n/format/number'

const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
/** Shortest height (percent) a non-zero bar gets, so it never vanishes. */
const MIN_BAR_PERCENT = 3

/**
 * Rounds a maximum up to an even number so the 50% tick is whole.
 *
 * @example getNiceMax(212) // 250
 */
export const getNiceMax = (max: number): number => {
  if (max <= 0) return 0
  const magnitude = 10 ** Math.floor(Math.log10(max))
  for (const step of NICE_STEPS) {
    const candidate = step * magnitude
    if (
      candidate >= max &&
      Number.isInteger(candidate) &&
      candidate % 2 === 0
    ) {
      return candidate
    }
  }
  return magnitude * 10
}

/** Gridlines at 0, 50% and 100% of the rounded ceiling (baseline only if empty). */
export const getTicks = (max: number): ChartTick[] => {
  const niceMax = getNiceMax(max)
  if (niceMax === 0) return [{ value: 0, percent: 0 }]
  return [0, niceMax / 2, niceMax].map((value) => ({
    value,
    percent: (value / niceMax) * 100,
  }))
}

/** Bar height in percent of the plot; `0` stays flat, anything else stays visible. */
export const getBarHeight = (value: number, niceMax: number): number => {
  if (value <= 0 || niceMax <= 0) return 0
  return Math.max(MIN_BAR_PERCENT, (value / niceMax) * 100)
}

/** Whole-percent share of `total`; `0` without a total. */
export const getShare = (value: number, total: number): number =>
  total > 0 ? Math.round((value / total) * 100) : 0

/** `1980s` -> `'80s`; any other label is returned as is. */
export const getShortLabel = (label: string): string =>
  /^\d{2}(\d{2})s$/.test(label) ? `'${label.slice(2)}` : label

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

/** Text equivalent of the whole chart, for screen readers. */
/** `2010s`, which Spanish writes without the suffix (`2010`). */
export const getDecadeName = (label: string, locale?: Locale): string =>
  isTranslated(locale) ? splitDecadeLabel(label).year : label

export const getDecadeSummary = (
  bars: DecadeBar[],
  unit: string,
  locale?: Locale
): string => {
  const t = translator(locale)
  const total = bars.reduce((sum, { value }) => sum + value, 0)
  const title = t('{unit} by decade', { unit: capitalize(unit) })
  if (total === 0) return t('{title}: none', { title })
  const peak = bars.reduce(
    (best, bar) => (bar.value > best.value ? bar : best),
    bars[0]
  )
  return t('{title}: {total} in total, peak {peak} in the {decade}', {
    title,
    total: groupNumber(locale, total),
    peak: groupNumber(locale, peak.value),
    decade: getDecadeName(peak.label, locale),
  })
}

/** Sentence a screen reader hears for one column; a link says what it shows. */
export const getColumnText = (
  { label, value }: DecadeBar,
  {
    unit,
    total,
    isPeak,
    hasLink,
  }: { unit: string; total: number; isPeak: boolean; hasLink: boolean },
  locale?: Locale
): string => {
  const t = translator(locale)
  const decade = getDecadeName(label, locale)
  const count = groupNumber(locale, value)
  const lead =
    hasLink && value > 0
      ? t('Show {count} {unit} from the {decade}', { count, unit, decade })
      : `${decade}: ${count} ${unit}`
  const share = t('{share}% of the total', { share: getShare(value, total) })
  return [lead, share, isPeak && t('peak')].filter(Boolean).join(', ')
}

/** Splits `2010s` / `'10s` into the year part and the `s` suffix. */
export const splitDecadeLabel = (
  label: string
): { year: string; suffix: string } => {
  const match = /^(['\d]+)(s)$/.exec(label)
  return match
    ? { year: match[1], suffix: match[2] }
    : { year: label, suffix: '' }
}
