/**
 * The episodes of the next days, one row per day.
 *
 * @module domains/tv/services/tv-calendar/service
 */
import { calendarService } from '@anime/services/calendar'
import type { CalendarEpisode } from '@anime/types'
import { addDays, jstDateOf, weekStart } from '@anime/utils/calendar-time'

/** Days shown, today included. */
const DAYS = 7

export interface TvCalendarDay {
  /** Date in Japan, `YYYY-MM-DD`. */
  date: string
  episodes: CalendarEpisode[]
}

/** By hour; the ones without an hour close the day. */
const byHour = (a: CalendarEpisode, b: CalendarEpisode): number =>
  (a.minutes ?? Infinity) - (b.minutes ?? Infinity) || a.malId - b.malId

export const tvCalendarService = {
  /**
   * @param now - Epoch ms; the days start at its date in Japan
   * @returns Yesterday too: it may still be today where the viewer is
   * @throws {InfraError} On database failure
   */
  async getDays(now: number): Promise<TvCalendarDay[]> {
    const today = jstDateOf(now)
    const dates = Array.from({ length: DAYS + 1 }, (_, index) =>
      addDays(today, index - 1)
    )
    const weeks = await Promise.all(
      [...new Set(dates.map(weekStart))].map((monday) =>
        calendarService.getWeek(monday)
      )
    )
    // A week comes with the days around it, so two weeks overlap.
    const slots = new Map(
      weeks
        .flat()
        .map((slot) => [`${slot.malId}:${slot.date}:${slot.episode}`, slot])
    )
    return dates.map((date) => ({
      date,
      episodes: [...slots.values()]
        .filter((slot) => slot.date === date)
        .toSorted(byHour),
    }))
  },
}
