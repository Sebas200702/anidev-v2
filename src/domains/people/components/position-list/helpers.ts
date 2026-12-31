/**
 * Pure helpers of the positions list.
 *
 * @module domains/people/components/position-list/helpers
 */
import type { TablerIcon } from '@tabler/icons-react'
import {
  DEFAULT_POSITION_ICON,
  MIN_POSITION_PERCENT,
  POSITION_ICON_RULES,
} from './constants'
import { localizeRole } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { groupNumber } from '@shared/i18n/format/number'

/** Glyph of a position: the first keyword it contains, else a person. */
export const getPositionIcon = (name: string): TablerIcon => {
  const text = name.toLowerCase()
  const rule = POSITION_ICON_RULES.find(([keyword]) => text.includes(keyword))
  return rule ? rule[1] : DEFAULT_POSITION_ICON
}

/** Bar width in percent of the track, scaled to the largest count. */
export const getPositionWidth = (count: number, max: number): number => {
  if (count <= 0 || max <= 0) return 0
  return Math.max(MIN_POSITION_PERCENT, (count / max) * 100)
}

/** Whole-percent share of all credited positions (`0` without a total). */
export const getPositionShare = (count: number, total: number): number =>
  total > 0 ? Math.round((count / total) * 100) : 0

/** Link label of a position row (`Show 9 works credited as Director`). */
export const getPositionLinkLabel = (
  name: string,
  count: number,
  locale?: Locale
): string => {
  const t = translator(locale)
  const values = {
    count: groupNumber(locale, count),
    position: localizeRole(locale, name),
  }
  return count === 1
    ? t('Show {count} work credited as {position}', values)
    : t('Show {count} works credited as {position}', values)
}
