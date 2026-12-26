/**
 * Broadcast days and times in Japan time.
 *
 * @module domains/anime/utils/jst/util
 */
import type { AiringSlot } from '@anime/types'

/** Japan has no daylight saving: a fixed UTC+9. */
const JST_OFFSET_MS = 9 * 60 * 60 * 1000

const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const

/**
 * @param date - Any moment
 * @returns Its weekday in Japan, `0` (Sunday) to `6`
 */
export const getJstDay = (date: Date): number =>
  new Date(date.getTime() + JST_OFFSET_MS).getUTCDay()

/** @returns The date in Japan as `Friday, December 25`. */
export const formatJstDate = (date: Date): string =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Tokyo',
  }).format(date)

/**
 * @param value - Stored broadcast day (`Fridays`, `Monday`, `Unknown`)
 * @returns The weekday number, or `null` when it names no day
 */
export const toWeekday = (value: string | null | undefined): number | null => {
  const name = value?.trim().toLowerCase().replace(/s$/, '')
  const day = WEEKDAYS.findIndex((weekday) => weekday === name)
  return day === -1 ? null : day
}

/** The slots of one weekday, earliest first. */
export const airingOn = (
  slots: readonly AiringSlot[],
  day: number
): AiringSlot[] =>
  slots
    .filter((slot) => slot.day === day)
    .sort((a, b) => a.time.localeCompare(b.time))
