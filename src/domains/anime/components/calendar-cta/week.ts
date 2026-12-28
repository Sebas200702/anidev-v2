/**
 * Day and hour of a broadcast in a time zone.
 *
 * @module domains/anime/components/calendar-cta/week
 * @remarks Shared by the server (Japan) and the browser (viewer zone).
 */
import { zonedParts } from '@anime/utils/calendar-time'

export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const pad = (value: number) => String(value).padStart(2, '0')

/** @returns The weekday, `0` (Monday) to `6`, and `HH:MM` */
export const describeSlot = (at: number, zone: string) => {
  const { date, minutes } = zonedParts(at, zone)
  const day = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7
  const time = `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
  return { day, time }
}

/** @returns `Bogota (UTC−5)` */
export const describeZone = (zone: string, at: number): string => {
  const offset = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    timeZoneName: 'shortOffset',
  })
    .formatToParts(at)
    .find(({ type }) => type === 'timeZoneName')?.value
  const city = zone.split('/').at(-1)?.replaceAll('_', ' ') ?? zone
  const shown = offset?.replace('GMT', 'UTC').replace('-', '−') || 'UTC'
  return `${city} (${shown})`
}
