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
import { humanize, OPTION_LABELS } from '@search/utils/search-labels'
import type { FilterGroup, FilterOption } from './types'

/**
 * Options of `values`, checked when their slug is in `selected`.
 *
 * @param label - Display label of a value (known labels, else humanized)
 * @example
 * buildOptions(['TV', 'Movie'], ['tv'])
 * // [{ value: 'TV', label: 'TV', isChecked: true }, { value: 'Movie', … }]
 */
export const buildOptions = (
  values: readonly string[],
  selected: readonly string[] | undefined,
  label: (value: string) => string = (value) =>
    OPTION_LABELS[value] ?? humanize(value)
): FilterOption[] =>
  values.map((value) => ({
    value,
    label: label(value),
    isChecked: !!selected?.includes(slugify(value)),
  }))

/** A checkbox group of `values`, checked from the state. */
export const buildChecksGroup = (
  state: SearchUrlState,
  name: SearchSlugFacet,
  label: string,
  values: readonly string[]
): FilterGroup => ({
  name,
  label,
  kind: 'checks',
  options: buildOptions(values, state[name]),
  isLong: false,
})

/** Like {@link buildChecksGroup}, for long lists the panel folds. */
export const buildLongChecksGroup = (
  ...args: Parameters<typeof buildChecksGroup>
): FilterGroup => ({ ...buildChecksGroup(...args), isLong: true })

/** Closed vocabulary of a slug facet for the state's catalog (`[]` if open). */
export const getClosedValues = (state: SearchUrlState, name: SearchSlugFacet) =>
  SEARCH_CLOSED_FACETS[state.type]?.[name] ?? []

/** A checkbox group of the facet's closed vocabulary for the catalog. */
export const buildClosedChecksGroup = (
  state: SearchUrlState,
  name: SearchSlugFacet,
  label: string
): FilterGroup =>
  buildChecksGroup(state, name, label, getClosedValues(state, name))

/** The season select (`winter` … `fall`). */
export const buildSeasonGroup = (state: SearchUrlState): FilterGroup => ({
  name: 'season',
  label: 'Season',
  kind: 'select',
  options: buildOptions(SEARCH_SEASONS, state.season ? [state.season] : []),
})

/** A number input group. */
export const buildNumberGroup = (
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
export const buildDecadeGroup = (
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
      isChecked: decade === selected,
    })),
  }
}
