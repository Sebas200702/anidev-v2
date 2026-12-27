/**
 * Row of the manga calendar query.
 *
 * @module domains/manga/repositories/manga-calendar/types
 */

export interface CalendarChapterRow {
  malId: number
  title: string
  score: number | null
  date: string
  /** Works published that date, capped ones included. */
  dayTotal: number
  magazine: string | null
  genres: string[] | null
}
