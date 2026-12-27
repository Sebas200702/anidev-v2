/**
 * Props of the calendar card.
 *
 * @module domains/anime/components/calendar-card/types
 */

export interface CalendarCardProps {
  href: string
  title: string
  posterUrl: string
  /** Faint picture behind the text. */
  artUrl: string
  score: number | null
  genres: string[]
  /** Marks the cover: a film icon, or a book icon over stacked spines. */
  kind?: 'anime' | 'manga'
  /** `true` draws the wider cover of the season list. */
  wide?: boolean
  /** `true` loads the poster at once; lazy otherwise. */
  priority?: boolean
}
