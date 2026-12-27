/**
 * Props of the calendar opener and its view tabs.
 *
 * @module domains/anime/components/calendar-hero/types
 */

export type CalendarView = 'week' | 'season'

/** The next episode to air. */
export interface NextOnAir {
  title: string
  href: string
  posterUrl: string
  artUrl: string
  /** Instant it airs. */
  at: number
}

export interface CalendarHeroProps {
  /** Today's date in Japan, `YYYY-MM-DD`; the browser shows its own. */
  today: string
  /** Server time the countdown is first written from. */
  now: number
  view: CalendarView
  next?: NextOnAir | null
  /** Slots to count down through when the page lists no episodes. */
  slots?: NextOnAir[]
}

export interface CalendarViewsProps {
  view: CalendarView
}
