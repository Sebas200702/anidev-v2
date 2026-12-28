/**
 * The running week of the calendar, three titles a day.
 *
 * @module domains/search/services/welcome/week
 */
import { calendarService } from '@anime/services/calendar'
import type { CalendarEpisode } from '@anime/types'
import {
  broadcastInstant,
  formatClock,
  jstDateOf,
  weekDates,
  weekdayName,
  weekStart,
} from '@anime/utils/calendar-time'
import type { WelcomeDay } from '@search/types'
import { buildCatalogHref } from '@utils/entity-route'

const PER_DAY = 3

/** The best scored titles of a day, in airing order. */
const toSlots = (episodes: CalendarEpisode[], date: string) =>
  episodes
    .filter((episode) => episode.date === date)
    .toSorted((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, PER_DAY)
    .toSorted((a, b) => (a.minutes ?? 1440) - (b.minutes ?? 1440))
    .map(({ malId, title, posterUrl, minutes }) => ({
      at: minutes === null ? null : broadcastInstant(date, minutes),
      title,
      posterUrl,
      href: buildCatalogHref('anime', malId, title),
      time: minutes === null ? null : formatClock(minutes),
    }))

/**
 * @returns Seven days from Monday, or none when the week has no title
 * @throws {InfraError} On database failure
 */
export const loadWeek = async (now: number): Promise<WelcomeDay[]> => {
  const today = jstDateOf(now)
  const monday = weekStart(today)
  const episodes = await calendarService.getWeek(monday)
  const days = weekDates(monday).map((date) => ({
    date,
    label: weekdayName(date).slice(0, 3),
    day: Number(date.slice(-2)),
    isToday: date === today,
    slots: toSlots(episodes, date),
  }))
  return days.some(({ slots }) => slots.length > 0) ? days : []
}
