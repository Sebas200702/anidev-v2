/**
 * Options of the season list.
 *
 * @module domains/anime/utils/calendar-season/constants
 */

export const SEASON_NAMES = ['winter', 'spring', 'summer', 'fall'] as const

export const SEASON_FORMATS = [
  'TV',
  'ONA',
  'Movie',
  'OVA',
  'Special',
  'Music',
] as const

export const SEASON_SORTS = [
  { key: 'popularity', label: 'Popularity' },
  { key: 'date', label: 'Premiere date' },
  { key: 'score', label: 'Highest score' },
] as const

/** Cards per page, under the lead: 31 titles on the first screen. */
export const SEASON_PAGE_SIZE = 30
