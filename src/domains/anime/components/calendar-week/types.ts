/**
 * Props of the week view.
 *
 * @module domains/anime/components/calendar-week/types
 */
import type { CalendarEpisode } from '@anime/types'
import type { CalendarChapter } from '@manga/types'

export type CalendarKind = 'all' | 'anime' | 'manga'

export interface CalendarWeekProps {
  episodes: CalendarEpisode[]
  chapters: CalendarChapter[]
  /** Monday of the shown week. */
  monday: string
  /** Selected date. */
  day: string
  /** Today in Japan. */
  today: string
  kind: CalendarKind
  /** The URL named the week, so the browser keeps it. */
  isPinned: boolean
}
