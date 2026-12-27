/**
 * Weekly slots laid over the dates of a week, in Japan time.
 *
 * @module domains/anime/utils/calendar-week/util
 */
import {
  addDays,
  parseBroadcastTime,
  weekdayOf,
} from '@anime/utils/calendar-time'
import { toWeekday } from '@anime/utils/jst'
import type { AiredEpisode, WeekSource } from './types'

/**
 * Japanese dates that can fall inside a local week: from the Sunday before it
 * to the Monday after, for viewers on either side of Japan.
 */
export const windowDates = (monday: string): string[] =>
  Array.from({ length: 9 }, (_, index) => addDays(monday, index - 1))

/**
 * @param sources - Anime with their stored slot
 * @param monday - First day of the shown week
 * @returns One entry per slot date; titles without a day are left out and a
 * missing hour stays `null`
 */
export const buildWeekSlots = <T extends WeekSource>(
  sources: readonly T[],
  monday: string
): (T & { date: string; minutes: number | null })[] => {
  const dates = windowDates(monday)
  return sources.flatMap((source) => {
    const day = toWeekday(source.broadcastDay)
    const minutes = parseBroadcastTime(source.broadcastTime)
    const { airedFrom, airedTo } = source
    return dates
      .filter(
        (date) =>
          weekdayOf(date) === day &&
          (!airedFrom || date >= airedFrom) &&
          (!airedTo || date <= airedTo)
      )
      .map((date) => ({ ...source, date, minutes }))
  })
}

/**
 * The stored total can be stale for an airing title, and the dated episodes
 * are only the schedule known so far, so a contradicted total is unknown
 * rather than replaced by the highest dated number.
 *
 * @param episodes - Stored total
 * @param lastDated - Highest episode number with an air date
 * @returns The total, or `null` when unknown or passed by the schedule
 */
export const knownTotal = (
  episodes: number | null,
  lastDated: number | null
): number | null =>
  episodes !== null && lastDated !== null && lastDated > episodes
    ? null
    : episodes

/** The number of the episode aired on that date, or `null`. */
export const episodeNumber = (
  aired: readonly AiredEpisode[],
  animeId: number,
  date: string
): number | null =>
  aired.find((e) => e.animeId === animeId && e.aired === date)?.number ?? null
