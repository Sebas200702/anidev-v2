/**
 * What the week needs to know about an entry to place it.
 *
 * @module domains/anime/utils/calendar-agenda/types
 */

export interface AgendaEntry {
  kind: 'anime' | 'manga'
  /** Japanese date of the slot, or the publication date of a chapter. */
  date: string
  /** Instant it airs; `null` for a chapter or an unknown hour. */
  at: number | null
  cover: string
}

export interface AgendaDay {
  date: string
  episodes: number
  chapters: number
  /** Up to three covers, chapters first. */
  covers: string[]
}
