/**
 * Application service of the calendar.
 *
 * @module domains/anime/services/calendar/service
 */
import {
  calendarCountsCache,
  calendarSeasonCache,
  calendarWeekCache,
} from '@anime/cache/calendar'
import { calendarRepository } from '@anime/repositories/calendar'
import type {
  CalendarEpisode,
  CalendarSeasonAnime,
  CalendarSeasonCounts,
} from '@anime/types'
import {
  buildWeekSlots,
  episodeNumber,
  knownTotal,
  windowDates,
} from '@anime/utils/calendar-week'
import { toArt, toSeasonAnime } from './helpers'

export const calendarService = {
  /**
   * @param monday - First day of the week, `YYYY-MM-DD`
   * @returns The slots of the week and the days around it, in Japan dates
   * @throws {InfraError} On database failure
   */
  async getWeek(monday: string): Promise<CalendarEpisode[]> {
    return calendarWeekCache.wrap(monday, async () => {
      const dates = windowDates(monday)
      const [from, to] = [dates[0], dates[dates.length - 1]]
      const rows = await calendarRepository.findWeekly(from, to)
      const slots = buildWeekSlots(rows, monday)
      const aired = await calendarRepository.findAired(
        [...new Set(slots.map((slot) => slot.malId))],
        from,
        to
      )
      return slots.map((slot) => ({
        malId: slot.malId,
        title: slot.title,
        score: slot.score,
        studio: slot.studio,
        genres: (slot.genres ?? []).slice(0, 2),
        date: slot.date,
        minutes: slot.minutes,
        episode: episodeNumber(aired, slot.malId, slot.date),
        episodes: knownTotal(slot.episodes, slot.lastDated),
        ...toArt(slot),
      }))
    })
  },

  /**
   * @param season - Lower-case season name (`fall`)
   * @returns Every title of the season, most followed first
   */
  async getSeason(
    season: string,
    year: number
  ): Promise<CalendarSeasonAnime[]> {
    return calendarSeasonCache.wrap(`${season}-${year}`, async () =>
      (await calendarRepository.findSeason(season, year)).map(toSeasonAnime)
    )
  },

  async getSeasonCounts(year: number): Promise<CalendarSeasonCounts> {
    return calendarCountsCache.wrap(year, async () => {
      const counts = { winter: 0, spring: 0, summer: 0, fall: 0 }
      for (const row of await calendarRepository.findSeasonCounts(year)) {
        if (row.season in counts) {
          counts[row.season as keyof CalendarSeasonCounts] = row.count
        }
      }
      return counts
    })
  },
}
