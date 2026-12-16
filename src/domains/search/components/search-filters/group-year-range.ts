/**
 * Builder of the "From / To" year range filter (anime, manga, music).
 *
 * @module domains/search/components/search-filters/group-year-range
 */
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import { listYears } from './group-when'
import type { FilterGroup } from './types'

const buildBound = (
  name: 'from' | 'to',
  label: string,
  years: readonly string[],
  selected: number | undefined
): FilterGroup => ({
  name,
  label,
  kind: 'select',
  options: years.map((year) => ({
    value: year,
    label: year,
    isChecked: Number(year) === selected,
  })),
})

/**
 * Two year selects side by side, submitted as `from` and `to` and cleared
 * together.
 *
 * @param from - Oldest year offered
 */
export const buildYearRangeGroup = (
  state: SearchUrlState,
  from = 1917
): FilterGroup => {
  const years = listYears(from)
  return {
    name: 'from',
    label: 'Year range',
    kind: 'pair',
    options: [],
    children: [
      buildBound('from', 'From', years, state.yearFrom),
      buildBound('to', 'To', years, state.yearTo),
    ],
    clearHref:
      state.yearFrom || state.yearTo
        ? buildSearchPath({
            ...state,
            yearFrom: undefined,
            yearTo: undefined,
            page: 1,
          })
        : undefined,
  }
}
