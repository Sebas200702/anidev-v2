/**
 * Builder of the "when" filter: the season · year pair (anime) or the
 * year alone (manga).
 *
 * @module domains/search/components/search-filters/group-when
 */
import { SEARCH_SEASONS } from '@search/constants'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import { buildOptions } from './group-helpers'
import type { FilterGroup } from './types'

/** Years from next year back to `from`, newest first. */
export const listYears = (from: number): string[] => {
  const last = new Date().getFullYear() + 1
  return Array.from({ length: last - from + 1 }, (_, index) =>
    String(last - index)
  )
}

const buildYearGroup = (state: SearchUrlState, from: number): FilterGroup => {
  const years = listYears(from)
  return {
    name: 'year',
    label: 'Year',
    kind: 'select',
    options: years.map((year) => ({
      value: year,
      label: year,
      isChecked: Number(year) === state.year,
    })),
  }
}

/**
 * The year alone, labelled `Published` (manga).
 *
 * @param from - Oldest year offered
 */
export const buildPublishedGroup = (
  state: SearchUrlState,
  from = 1900
): FilterGroup => ({ ...buildYearGroup(state, from), label: 'Published' })

/**
 * Season and year side by side (anime), cleared together.
 *
 * @param from - Oldest year offered
 */
export const buildSeasonYearGroup = (
  state: SearchUrlState,
  from = 1917
): FilterGroup => {
  const year = buildYearGroup(state, from)
  const season: FilterGroup = {
    name: 'season',
    label: 'Season',
    kind: 'select',
    options: buildOptions(SEARCH_SEASONS, state.season ? [state.season] : []),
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
