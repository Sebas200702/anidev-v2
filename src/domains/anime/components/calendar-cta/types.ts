/**
 * Shapes of the calendar closing CTA.
 *
 * @module domains/anime/components/calendar-cta/types
 */
import type { CalendarEpisode } from '@anime/types'

/** One title of the week that can be picked. */
export interface WeekShow {
  malId: number
  title: string
  posterUrl: string
  href: string
  /** Epoch ms of its broadcast. */
  at: number
}

export interface CalendarCtaProps {
  /** Slots of the current week; may stream in after the page. */
  episodes: CalendarEpisode[] | Promise<CalendarEpisode[]>
  /** First day of the current week, `YYYY-MM-DD`. */
  monday: string
  /** `Fall 2026`. */
  season: string
}
