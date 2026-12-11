/**
 * Anime broadcast season for a date.
 *
 * @module shared/components/header/season
 */
import { ANIME_SEASONS, COUR_WEEKS } from './constants'

export type AnimeSeasonName = (typeof ANIME_SEASONS)[number]

export interface AnimeSeason {
  name: AnimeSeasonName
  year: number
  /** 1-based week of the cour, capped at {@link AnimeSeason.totalWeeks}. */
  week: number
  totalWeeks: number
}

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000

/**
 * Resolves the broadcast season and the current week of its cour.
 *
 * @param date - The moment to resolve (read in UTC)
 * @returns Season name, year, week and cour length
 *
 * @remarks
 * Seasons follow the calendar quarters, as the Japanese TV schedule does, and
 * a cour runs {@link COUR_WEEKS} weeks; the last days of a long quarter stay
 * on the final week instead of overflowing.
 *
 * @example
 * ```typescript
 * getAnimeSeason(new Date('2026-12-10'))
 * // { name: 'Fall', year: 2026, week: 11, totalWeeks: 13 }
 * ```
 */
export const getAnimeSeason = (date: Date): AnimeSeason => {
  const year = date.getUTCFullYear()
  const quarter = Math.floor(date.getUTCMonth() / 3)
  const seasonStart = Date.UTC(year, quarter * 3, 1)
  const elapsedWeeks = Math.floor((date.getTime() - seasonStart) / MS_PER_WEEK)

  return {
    name: ANIME_SEASONS[quarter],
    year,
    week: Math.min(COUR_WEEKS, elapsedWeeks + 1),
    totalWeeks: COUR_WEEKS,
  }
}
