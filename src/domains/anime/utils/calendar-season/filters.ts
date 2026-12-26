/**
 * The season filters as the URL carries them.
 *
 * @module domains/anime/utils/calendar-season/filters
 */
import { JST_OFFSET_MINUTES } from '@anime/utils/calendar-time'
import { SEASON_FORMATS, SEASON_SORTS } from './constants'
import type { SeasonFilters } from './types'

const integer = (value: string | null, min: number, max: number) => {
  const number = value === null || value === '' ? Number.NaN : Number(value)
  return Number.isInteger(number) && number >= min && number <= max
    ? number
    : null
}

/** Unknown values fall back to the defaults. */
export const parseSeasonFilters = (params: URLSearchParams): SeasonFilters => ({
  format:
    SEASON_FORMATS.find((value) => value === params.get('format')) ?? null,
  genre: params.get('genre')?.slice(0, 40) || null,
  weekday: integer(params.get('weekday'), 0, 6),
  sort:
    SEASON_SORTS.find(({ key }) => key === params.get('sort'))?.key ??
    'popularity',
  offset: integer(params.get('tz'), -720, 840) ?? JST_OFFSET_MINUTES,
  page: integer(params.get('page'), 1, 100) ?? 1,
})
