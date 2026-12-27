/**
 * Public exports for the week view.
 *
 * @module domains/anime/components/calendar-week
 */
export { default as CalendarWeek } from './calendar-week.astro'
export {
  buildWeekView,
  toChapterEntry,
  toEpisodeEntry,
  upcomingSlots,
} from './helpers'
export type { CalendarKind, CalendarWeekProps } from './types'
