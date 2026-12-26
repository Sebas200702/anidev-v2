/**
 * Payload of the manga cards of `/calendar`.
 *
 * @module domains/manga/types/manga-calendar
 */

/** A manga with a chapter published on a date; chapters have no hour. */
export interface CalendarChapter {
  malId: number
  title: string
  score: number | null
  /** Publication date, `YYYY-MM-DD`, the same in every time zone. */
  date: string
  magazine: string | null
  genres: string[]
  posterUrl: string
}
