/**
 * The week view as the URL carries it.
 *
 * @module domains/anime/utils/calendar-url/week-params
 */
import {
  isCalendarDate,
  jstDateOf,
  weekStart,
} from '@anime/utils/calendar-time'

/** Weeks further from today than this are not listed (nor cached). */
const MAX_DISTANCE_MS = 366 * 86_400_000

const near = (date: string | null, now: number): date is string =>
  isCalendarDate(date) &&
  Math.abs(Date.parse(`${date}T00:00:00Z`) - now) <= MAX_DISTANCE_MS

export const parseWeekParams = (params: URLSearchParams, now: number) => {
  const today = jstDateOf(now)
  const week = params.get('week')
  const asked = params.get('day')
  const isPinned = near(week, now)
  const picked = near(asked, now) ? asked : null
  const monday = weekStart(isPinned ? week : (picked ?? today))
  const inWeek = (date: string | null) => !!date && weekStart(date) === monday
  const fallback = inWeek(today) ? today : monday
  const day = picked && inWeek(picked) ? picked : fallback
  const value = params.get('kind')
  const kind = value === 'anime' || value === 'manga' ? value : 'all'
  return {
    today,
    monday,
    day,
    kind: kind as 'all' | 'anime' | 'manga',
    isPinned,
  }
}
