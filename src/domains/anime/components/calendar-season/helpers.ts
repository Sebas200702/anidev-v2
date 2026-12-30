/**
 * Season labels and the slot line of a premiere.
 *
 * @module domains/anime/components/calendar-season/helpers
 */
import { clientText } from '@shared/i18n/translate/client'
import type { CalendarSeasonAnime } from '@anime/types'
import {
  formatClock,
  monthName,
  WEEKDAY_NAMES,
} from '@anime/utils/calendar-time'
import type { PremierePrecision } from '@utils/premiere-date'

export const SEASON_TILES = [
  { id: 'winter', label: 'Winter', kanji: '冬', months: 'Jan to Mar' },
  { id: 'spring', label: 'Spring', kanji: '春', months: 'Apr to Jun' },
  { id: 'summer', label: 'Summer', kanji: '夏', months: 'Jul to Sep' },
  { id: 'fall', label: 'Fall', kanji: '秋', months: 'Oct to Dec' },
] as const

/** `Fridays 23:00` in Japan; `null` without a weekday, as for movies. */
export const slotLine = ({ day, minutes }: CalendarSeasonAnime) => {
  if (day === null) return null
  const name = clientText(`${WEEKDAY_NAMES[day]}s`)
  return minutes === null ? name : `${name} ${formatClock(minutes)}`
}

/**
 * The large figure and two small lines of a premiere; `null` is "TBA".
 * An unconfirmed day or month is never shown.
 */
export const premiereDate = (
  airedFrom: string | null,
  precision: PremierePrecision | null
) => {
  if (!airedFrom) return null
  const year = airedFrom.slice(0, 4)
  if (precision === 'year') {
    return { big: year, top: clientText('Date'), bottom: clientText('TBA') }
  }
  const month = monthName(airedFrom).slice(0, 3)
  return precision === 'month'
    ? { big: month, top: year, bottom: clientText('Day TBA') }
    : { big: airedFrom.slice(8, 10), top: month, bottom: year }
}

/** Splits years, in the order given, into one group per decade. */
export const groupByDecade = (years: number[]) => {
  const groups: { decade: number; years: number[] }[] = []
  for (const year of years) {
    const decade = year - (year % 10)
    const last = groups.at(-1)
    if (last?.decade === decade) last.years.push(year)
    else groups.push({ decade, years: [year] })
  }
  return groups
}
