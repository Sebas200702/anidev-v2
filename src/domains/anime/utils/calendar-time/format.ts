/**
 * Dates of the calendar as copy.
 *
 * @module domains/anime/utils/calendar-time/format
 */
import { addDays, weekdayOf } from './dates'
import { MONTH_NAMES, WEEKDAY_NAMES, formatClock } from './labels'
import { JST_ZONE, zonedParts } from './util'

const dayOf = (date: string) => Number(date.slice(8, 10))

export const monthName = (date: string): string =>
  MONTH_NAMES[Number(date.slice(5, 7)) - 1]

export const weekdayName = (date: string): string =>
  WEEKDAY_NAMES[weekdayOf(date)]

/** `Friday 25 December` */
export const dayTitle = (date: string): string =>
  `${weekdayName(date)} ${dayOf(date)} ${monthName(date)}`

/** `Fri 25 Dec` */
export const shortDay = (date: string): string =>
  `${weekdayName(date).slice(0, 3)} ${dayOf(date)} ${monthName(date).slice(0, 3)}`

/** `21 to 27 December`, or both months when the week crosses them. */
export const weekRange = (monday: string): string => {
  const sunday = addDays(monday, 6)
  const first =
    monthName(monday) === monthName(sunday)
      ? `${dayOf(monday)}`
      : `${dayOf(monday)} ${monthName(monday)}`
  return `${first} to ${dayOf(sunday)} ${monthName(sunday)}`
}

/** `JST Fri 23:00`; an unknown hour reads `JST Fri`. */
export const jstLabel = (date: string, minutes: number | null): string => {
  const day = weekdayName(date).slice(0, 3)
  return minutes === null ? `JST ${day}` : `JST ${day} ${formatClock(minutes)}`
}

/** The JST label of an instant. */
export const jstLabelAt = (at: number): string => {
  const { date, minutes } = zonedParts(at, JST_ZONE)
  return jstLabel(date, minutes)
}
