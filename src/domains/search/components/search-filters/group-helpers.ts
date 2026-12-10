/**
 * Builders of the filter groups: checks, selects, numbers, decades.
 *
 * @module domains/search/components/search-filters/group-helpers
 */
import { SEARCH_CLOSED_FACETS, SEARCH_SEASONS } from '@search/constants'
import {
  slugify,
  type SearchSlugFacet,
  type SearchUrlKey,
  type SearchUrlState,
} from '@search/utils/search-url'
import { humanize, OPTION_LABELS } from './labels'
import type { FilterGroup, FilterOption } from './types'

export const options = (
  values: readonly string[],
  selected: readonly string[] | undefined,
  label: (value: string) => string = (value) =>
    OPTION_LABELS[value] ?? humanize(value)
): FilterOption[] =>
  values.map((value) => ({
    value,
    label: label(value),
    checked: !!selected?.includes(slugify(value)),
  }))

export const checks = (
  state: SearchUrlState,
  name: SearchSlugFacet,
  label: string,
  values: readonly string[],
  isLong = false
): FilterGroup => ({
  name,
  label,
  kind: 'checks',
  options: options(values, state[name]),
  isLong,
})

export const closed = (state: SearchUrlState, name: SearchSlugFacet) =>
  SEARCH_CLOSED_FACETS[state.type]?.[name] ?? []

export const seasonGroup = (state: SearchUrlState): FilterGroup => ({
  name: 'season',
  label: 'Season',
  kind: 'select',
  options: options(SEARCH_SEASONS, state.season ? [state.season] : []),
})

/** A number input group. */
export const numberGroup = (
  name: SearchUrlKey,
  label: string,
  value: number | undefined,
  bounds: Pick<FilterGroup, 'min' | 'max' | 'step'>
): FilterGroup => ({
  name,
  label,
  kind: 'number',
  options: [],
  value,
  ...bounds,
})

/** A decade select from `from` up to the current decade. */
export const decadeOptions = (
  name: SearchUrlKey,
  label: string,
  selected: number | undefined,
  from: number
): FilterGroup => {
  const last = Math.floor(new Date().getFullYear() / 10) * 10
  const decades = Array.from(
    { length: (last - from) / 10 + 1 },
    (_, index) => last - index * 10
  )
  return {
    name,
    label,
    kind: 'select',
    options: decades.map((decade) => ({
      value: String(decade),
      label: `${decade}s`,
      checked: decade === selected,
    })),
  }
}
