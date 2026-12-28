/**
 * The calendar's time copy.
 *
 * @module domains/anime/utils/calendar-time/labels
 */
import { clientText } from '@shared/i18n/translate/client'
import { JST_OFFSET_MINUTES, offsetMinutes } from './util'

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

/** @returns `HH:MM` of minutes after midnight */
export const formatClock = (minutes: number): string => {
  const day = ((minutes % 1440) + 1440) % 1440
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(Math.floor(day / 60))}:${pad(day % 60)}`
}

/** @param ms - Time left until the slot */
export const countdownLabel = (ms: number): string => {
  const minutes = Math.ceil(ms / 60_000)
  if (minutes <= 0) return clientText('On air now')
  if (minutes >= 48 * 60)
    return clientText('Airs in {days} d', {
      days: Math.floor(minutes / 1440),
    })
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return clientText('Airs in {minutes} min', { minutes: rest })
  return rest
    ? clientText('Airs in {hours} h {minutes} min', { hours, minutes: rest })
    : clientText('Airs in {hours} h', { hours })
}

const span = (minutes: number): string => {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours} h ${rest} min` : `${hours} h`
}

const japanGap = (gap: number): string => {
  if (gap === 0) return clientText('Japan (JST) time')
  return gap > 0
    ? clientText('Japan (JST) is {gap} ahead', { gap: span(gap) })
    : clientText('Japan (JST) is {gap} behind', { gap: span(-gap) })
}

/** City, UTC offset and distance to Japan of a time zone. */
export const zoneLabel = (timeZone: string, now: number) => {
  const offset = offsetMinutes(timeZone, now)
  const size = Math.abs(offset)
  const sign = offset < 0 ? '−' : '+'
  const rest = size % 60
  const hours = `${Math.floor(size / 60)}${rest ? `:${rest}` : ''}`
  const gap = JST_OFFSET_MINUTES - offset
  return {
    city: (timeZone.split('/').at(-1) ?? timeZone).replaceAll('_', ' '),
    offset: `UTC${sign}${hours}`,
    japan: japanGap(gap),
  }
}
