/**
 * "Coming soon" copy of an unreleased episode, for the server and the browser.
 *
 * @module domains/anime/utils/episode-release/label
 */
import { jstDateOf } from '@anime/utils/calendar-time'
import {
  premierePrecision,
  unconfirmedPremiereLabel,
} from '@utils/premiere-date'
import type { EpisodeRelease } from './types'

/** Where a day or hour that must not shift is read. */
export const RELEASE_HOME_ZONE = 'Asia/Tokyo'

export interface ComingSoonLabel {
  status: 'Coming soon'
  /** Absent when no date is known. */
  date?: string
}

const partsOf = (instant: number, timeZone: string) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map(({ type, value }) => [type, value])
  )

/** `2027 (date TBA)` / `Oct 2026 (day TBA)` of a premiere stored as day 1. */
const unconfirmed = (instant: number) => {
  const day = jstDateOf(instant)
  const facts = { airedFrom: day, status: 'Not yet aired', broadcastDay: null }
  return unconfirmedPremiereLabel(day, premierePrecision(facts))
}

/**
 * @param release - `null` or without `airsAt` reads only "Coming soon"
 * @param timeZone - The viewer's; only used when the hour is known
 * @example
 * comingSoonLabel(release, { timeZone: 'Asia/Tokyo', now: Date.now() })
 * // { status: 'Coming soon', date: 'Sun 27 Dec, 23:00' }
 */
export const comingSoonLabel = (
  release: EpisodeRelease | null,
  { timeZone, now }: { timeZone: string; now: number }
): ComingSoonLabel => {
  const status = 'Coming soon'
  if (!release?.airsAt) return { status }
  const instant = Date.parse(release.airsAt)
  if (!release.isDayKnown) return { status, date: unconfirmed(instant) }
  const zone = release.isTimeKnown ? timeZone : RELEASE_HOME_ZONE
  const at = partsOf(instant, zone)
  const year = at.year === partsOf(now, zone).year ? '' : ` ${at.year}`
  const day = `${at.day} ${at.month}${year}`
  if (release.isEstimated) return { status, date: `Expected ${day}` }
  const time = release.isTimeKnown ? `, ${at.hour}:${at.minute}` : ''
  return { status, date: `${at.weekday} ${day}${time}` }
}
