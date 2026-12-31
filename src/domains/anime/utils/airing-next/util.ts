/**
 * The next broadcasts of weekly Japanese slots.
 *
 * @module domains/anime/utils/airing-next/util
 * @remarks Pure and shared by the server (JST) and the browser (viewer zone).
 */
import { clientText } from '@shared/i18n/translate/client'
import type { AiringSlot } from '@anime/types'
import {
  addDays,
  broadcastInstant,
  jstDateOf,
  parseBroadcastTime,
  weekdayName,
  weekdayOf,
  zonedParts,
} from '@anime/utils/calendar-time'
import type { UpcomingSlot } from './types'

/** How far ahead a render looks, so a stale cached page still has rows. */
export const AIRING_WINDOW_MS = 36 * 3_600_000

/** How many episodes the landing shows. */
export const AIRING_SHOWN = 6

/** Yesterday first: its late-night slots (`25:30`) may still be to come. */
const DAY_OFFSETS = [-1, 0, 1, 2, 3, 4, 5, 6, 7]

const nextInstant = (
  day: number,
  minutes: number,
  now: number
): number | undefined => {
  const today = jstDateOf(now)
  for (const offset of DAY_OFFSETS) {
    const date = addDays(today, offset)
    if (weekdayOf(date) !== day) continue
    const at = broadcastInstant(date, minutes)
    if (at > now) return at
  }
  return undefined
}

/** @returns The slots airing after `now` and within the window, soonest first */
export const upcomingSlots = (
  slots: readonly AiringSlot[],
  now: number,
  windowMs: number
): UpcomingSlot[] =>
  slots
    .flatMap((slot) => {
      const minutes = parseBroadcastTime(slot.time)
      if (minutes === null) return []
      const at = nextInstant(slot.day, minutes, now)
      return at && at - now <= windowMs ? [{ ...slot, at }] : []
    })
    .sort((a, b) => a.at - b.at)

/** @returns `Today`, `Tomorrow` or the short weekday of `at` in `timeZone` */
export const dayLabel = (at: number, now: number, timeZone: string): string => {
  const { date } = zonedParts(at, timeZone)
  const today = zonedParts(now, timeZone).date
  if (date === today) return clientText('Today')
  if (date === addDays(today, 1)) return clientText('Tomorrow')
  return weekdayName(date).slice(0, 3)
}
