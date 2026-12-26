/**
 * Broadcast slots from Japan time to any time zone.
 *
 * @module domains/anime/utils/calendar-time/util
 * @remarks Pure and shared by the server (JST) and the browser (viewer zone).
 */
import { addDays, weekdayOf } from './dates'

/** Japan has no daylight saving: a fixed UTC+9. */
export const JST_OFFSET_MINUTES = 540

/** Highest hour of the Japanese late-night notation (`25:30`). */
const LAST_HOUR = 29

export const JST_ZONE = 'Asia/Tokyo'

/** @returns Minutes after midnight, or `null` when no hour is known */
export const parseBroadcastTime = (
  value: string | null | undefined
): number | null => {
  const match = /^(\d{1,2}):([0-5]\d)/.exec(value?.trim() ?? '')
  if (!match || Number(match[1]) > LAST_HOUR) return null
  return Number(match[1]) * 60 + Number(match[2])
}

/** @returns Epoch ms of `minutes` after midnight of a Japanese date */
export const broadcastInstant = (date: string, minutes: number): number =>
  Date.parse(`${date}T00:00:00Z`) + (minutes - JST_OFFSET_MINUTES) * 60_000

const formatters = new Map<string, Intl.DateTimeFormat>()

const formatter = (timeZone: string) => {
  let value = formatters.get(timeZone)
  if (!value) {
    value = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    formatters.set(timeZone, value)
  }
  return value
}

/** @returns The date and minutes of the day that `at` is in `timeZone` */
export const zonedParts = (at: number, timeZone: string) => {
  const parts: Record<string, string> = {}
  for (const { type, value } of formatter(timeZone).formatToParts(at)) {
    parts[type] = value
  }
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  }
}

/** @returns The date in Japan of an instant */
export const jstDateOf = (at: number): string => zonedParts(at, JST_ZONE).date

/** @returns Minutes `timeZone` is ahead of UTC at `at` */
export const offsetMinutes = (timeZone: string, at: number): number => {
  const { date, minutes } = zonedParts(at, timeZone)
  const local = Date.parse(`${date}T00:00:00Z`) + minutes * 60_000
  return Math.round((local - Math.floor(at / 60_000) * 60_000) / 60_000)
}

/**
 * A weekly JST slot as the viewer sees its next occurrence.
 *
 * @param jstDay - Weekday in Japan, `0` (Sunday) to `6`
 * @param minutes - Minutes after midnight in Japan
 */
export const localSlot = (
  jstDay: number,
  minutes: number,
  timeZone: string,
  now: number
) => {
  const today = jstDateOf(now)
  const date = addDays(today, (jstDay - weekdayOf(today) + 7) % 7)
  const local = zonedParts(broadcastInstant(date, minutes), timeZone)
  return { weekday: weekdayOf(local.date), minutes: local.minutes }
}
