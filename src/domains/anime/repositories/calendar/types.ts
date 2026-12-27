/**
 * Rows of the calendar queries.
 *
 * @module domains/anime/repositories/calendar/types
 */

export interface CalendarAnimeRow {
  malId: number
  title: string
  type: string | null
  status: string | null
  score: number | null
  members: number | null
  episodes: number | null
  broadcastDay: string | null
  broadcastTime: string | null
  airedFrom: string | null
  airedTo: string | null
  studio: string | null
  genres: string[] | null
  hasBanner: boolean
  synopsis: string | null
}

export interface CalendarWeeklyRow extends CalendarAnimeRow {
  /** Highest episode number with an air date; `null` without one. */
  lastDated: number | null
}

export interface SeasonCountRow {
  season: string
  count: number
}
