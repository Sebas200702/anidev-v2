/**
 * The season view as the URL carries it.
 *
 * @module domains/anime/utils/calendar-url/season-params
 */
import {
  parseSeasonFilters,
  SEASON_NAMES,
  type SeasonFilters,
} from '@anime/utils/calendar-season'
import { jstDateOf } from '@anime/utils/calendar-time'
import { calendarHref, CALENDAR_PATH } from './util'

const FIRST_YEAR = 1960

export type SeasonName = (typeof SEASON_NAMES)[number]

export interface SeasonPageState {
  season: SeasonName
  year: number
  /** The season on air. */
  current: { season: SeasonName; year: number }
  filters: SeasonFilters
}

/**
 * @returns The years the season view opens, newest first
 */
export const seasonYears = (currentYear: number): number[] =>
  Array.from(
    { length: currentYear + 2 - FIRST_YEAR },
    (_, index) => currentYear + 1 - index
  )

export const parseSeasonPage = (
  params: URLSearchParams,
  now: number
): SeasonPageState => {
  const today = jstDateOf(now)
  const current = {
    season: SEASON_NAMES[Math.floor((Number(today.slice(5, 7)) - 1) / 3)],
    year: Number(today.slice(0, 4)),
  }
  const year = Number(params.get('year'))
  return {
    season:
      SEASON_NAMES.find((name) => name === params.get('season')) ??
      current.season,
    year: seasonYears(current.year).includes(year) ? year : current.year,
    current,
    filters: parseSeasonFilters(params),
  }
}

export type SeasonChange = Partial<
  SeasonFilters & { season: SeasonName; year: number }
>

/**
 * @param change - What differs from `state`; a change of filter restarts the
 * list on page 1
 */
export const seasonHref = (
  state: SeasonPageState,
  change: SeasonChange = {},
  path: string = CALENDAR_PATH
): string => {
  const next = { ...state, ...state.filters, page: 1, ...change }
  const href = calendarHref({
    view: 'season',
    year: next.year,
    season: next.season,
    format: next.format,
    genre: next.genre,
    weekday: next.weekday,
    sort: next.sort === 'popularity' ? null : next.sort,
    // Japan time is the default, and only the weekday filter reads the zone.
    tz: next.weekday === null || next.offset === 540 ? null : next.offset,
    page: next.page > 1 ? next.page : null,
  })
  return href.replace(CALENDAR_PATH, path)
}
