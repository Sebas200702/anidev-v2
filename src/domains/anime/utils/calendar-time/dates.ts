/**
 * Calendar dates as `YYYY-MM-DD` strings, free of any time zone.
 *
 * @module domains/anime/utils/calendar-time/dates
 */
const DAY_MS = 86_400_000

const toUtc = (date: string): number => Date.parse(`${date}T00:00:00Z`)

/** @returns The date `days` after (or before) `date` */
export const addDays = (date: string, days: number): string =>
  new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10)

/** @returns The weekday, `0` (Sunday) to `6` */
export const weekdayOf = (date: string): number =>
  new Date(toUtc(date)).getUTCDay()

/** @returns The Monday of the week that holds `date` */
export const weekStart = (date: string): string =>
  addDays(date, -((weekdayOf(date) + 6) % 7))

/** @returns The seven dates of the week, Monday first */
export const weekDates = (monday: string): string[] =>
  Array.from({ length: 7 }, (_, index) => addDays(monday, index))

/** True for a real `YYYY-MM-DD` date. */
export const isCalendarDate = (value: string | null | undefined) =>
  !!value &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(toUtc(value)) &&
  new Date(toUtc(value)).toISOString().slice(0, 10) === value
