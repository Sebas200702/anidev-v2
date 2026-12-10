/**
 * Builder of the "when" filter: the season · year pair (anime) or the
 * year alone (manga).
 *
 * @module domains/search/components/search-filters/group-when
 */
import { SEARCH_SEASONS } from '@search/constants'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import { options } from './group-helpers'
import type { FilterGroup } from './types'

/** Years from next year back to `from`, newest first. */
const yearGroup = (state: SearchUrlState, from: number): FilterGroup => {
  const last = new Date().getFullYear() + 1
  const years = Array.from({ length: last - from + 1 }, (_, index) =>
    String(last - index)
  )
  return {
    name: 'year',
    label: 'Year',
    kind: 'select',
    options: years.map((year) => ({
      value: year,
      label: year,
      checked: Number(year) === state.year,
    })),
  }
}

/** Season and year side by side (anime), or the year alone (manga). */
export const whenGroup = (
  state: SearchUrlState,
  hasSeason: boolean,
  from = hasSeason ? 1917 : 1900
): FilterGroup => {
  const year = yearGroup(state, from)
  if (!hasSeason) return { ...year, label: 'Published' }
  const season: FilterGroup = {
    name: 'season',
    label: 'Season',
    kind: 'select',
    options: options(SEARCH_SEASONS, state.season ? [state.season] : []),
  }
  return {
    name: 'season',
    label: 'Season · year',
    kind: 'pair',
    options: [],
    children: [season, year],
    clearHref:
      state.season || state.year
        ? buildSearchPath({
            ...state,
            season: undefined,
            year: undefined,
            page: 1,
          })
        : undefined,
  }
}
