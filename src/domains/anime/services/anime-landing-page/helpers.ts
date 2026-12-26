/**
 * Constants and search states of the anime landing.
 *
 * @module domains/anime/services/anime-landing-page/helpers
 */
import type { SearchUrlState } from '@search/utils/search-url'

export const LANDING_DECADES = [
  { label: '80s', yearFrom: 1980, yearTo: 1989 },
  { label: '90s', yearFrom: 1990, yearTo: 1999 },
  { label: '00s', yearFrom: 2000, yearTo: 2009 },
  { label: '10s', yearFrom: 2010, yearTo: 2019 },
  { label: '20s', yearFrom: 2020, yearTo: 2029 },
] as const

/** An anime search with only the given facets, most popular first. */
export const searchState = (
  facets: Partial<SearchUrlState>
): SearchUrlState => ({
  type: 'anime',
  genre: [],
  status: [],
  format: [],
  sort: 'popularity',
  page: 1,
  ...facets,
})
