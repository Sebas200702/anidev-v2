/**
 * Filters of the season list.
 *
 * @module domains/anime/utils/calendar-season/types
 */
import type { SEASON_FORMATS, SEASON_SORTS } from './constants'

export type SeasonFormat = (typeof SEASON_FORMATS)[number]

export type SeasonSort = (typeof SEASON_SORTS)[number]['key']

export interface SeasonFilters {
  /** `null` is every format but music videos. */
  format: SeasonFormat | null
  genre: string | null
  /** The viewer's weekday, `0` (Sunday) to `6`. */
  weekday: number | null
  sort: SeasonSort
  /** Minutes the viewer's zone is ahead of UTC (`540` is Japan). */
  offset: number
  page: number
}
