/**
 * Props of the season view.
 *
 * @module domains/anime/components/calendar-season/types
 */
import type { CalendarSeasonAnime, CalendarSeasonCounts } from '@anime/types'
import type { SeasonPageState } from '@anime/utils/calendar-url'

export interface CalendarSeasonProps {
  state: SeasonPageState
  counts: CalendarSeasonCounts
  /** Every title of the season. */
  items: CalendarSeasonAnime[]
}

/** The filtered season, as `selectSeason` returns it. */
export interface SeasonSelection {
  lead: CalendarSeasonAnime | null
  shown: CalendarSeasonAnime[]
  pageItems: CalendarSeasonAnime[]
  count: number
  total: number
  hasMore: boolean
}
