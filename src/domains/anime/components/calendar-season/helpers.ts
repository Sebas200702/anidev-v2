/**
 * Season labels and the slot line of a premiere.
 *
 * @module domains/anime/components/calendar-season/helpers
 */
import type { CalendarSeasonAnime } from '@anime/types'
import {
  formatClock,
  MONTH_NAMES,
  WEEKDAY_NAMES,
} from '@anime/utils/calendar-time'

export const SEASON_TILES = [
  { id: 'winter', label: 'Winter', kanji: '冬', months: 'Jan to Mar' },
  { id: 'spring', label: 'Spring', kanji: '春', months: 'Apr to Jun' },
  { id: 'summer', label: 'Summer', kanji: '夏', months: 'Jul to Sep' },
  { id: 'fall', label: 'Fall', kanji: '秋', months: 'Oct to Dec' },
] as const

/** `Fridays 23:00` in Japan; `null` without a weekday, as for movies. */
export const slotLine = ({ day, minutes }: CalendarSeasonAnime) => {
  if (day === null) return null
  const name = `${WEEKDAY_NAMES[day]}s`
  return minutes === null ? name : `${name} ${formatClock(minutes)}`
}

/** Day number, short month and year of a premiere; `null` is "TBA". */
export const premiereDate = (airedFrom: string | null) =>
  airedFrom
    ? {
        day: airedFrom.slice(8, 10),
        month: MONTH_NAMES[Number(airedFrom.slice(5, 7)) - 1].slice(0, 3),
        year: airedFrom.slice(0, 4),
      }
    : null
