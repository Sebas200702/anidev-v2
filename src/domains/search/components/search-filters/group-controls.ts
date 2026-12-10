/**
 * Builders of the compact filter controls: segments, switches, the
 * season · year pair and the applied-company links.
 *
 * @module domains/search/components/search-filters/group-controls
 */
import { SEARCH_SEASONS } from '@search/constants'
import { removeSearchFacet } from '@search/utils/search-links/transitions'
import {
  buildSearchPath,
  type SearchUrlKey,
  type SearchUrlState,
} from '@search/utils/search-url'
import { options } from './group-helpers'
import type { FilterGroup, FilterOption } from './types'

const ANY: FilterOption = { value: '', label: 'Any', checked: false }

/**
 * A single numeric choice as a segment: `Any` plus each step as `N+`, the
 * current value added when it is not a step (a hand-written URL).
 */
export const numberSegment = (
  name: SearchUrlKey,
  label: string,
  current: number | undefined,
  steps: readonly number[]
): FilterGroup => {
  const values = [...new Set([...steps, ...(current == null ? [] : [current])])]
  return {
    name,
    label,
    kind: 'segment',
    options: [
      { ...ANY, checked: current == null },
      ...values
        .sort((a, b) => a - b)
        .map((value) => ({
          value: String(value),
          label: `${value}+`,
          checked: value === current,
        })),
    ],
  }
}

/** Minimum score as a 0–10 slider in half steps (0 = any score). */
export const scoreRange = (state: SearchUrlState): FilterGroup => ({
  name: 'score',
  label: 'Score',
  kind: 'range',
  options: [],
  value: state.scoreMin ?? 0,
  min: 0,
  max: 10,
  step: 0.5,
})

/** Turns a checks group into a single-choice segment with `Any` first. */
export const asSegment = (
  group: FilterGroup,
  anyLabel = 'Any'
): FilterGroup => {
  const checked = group.options.filter((option) => option.checked)
  return {
    ...group,
    kind: 'segment',
    options: [
      { ...ANY, label: anyLabel, checked: checked.length !== 1 },
      ...group.options.map((option) => ({
        ...option,
        checked: checked.length === 1 && option.checked,
      })),
    ],
  }
}

/** Turns a one-option checks group into a switch. */
export const asToggle = (group: FilterGroup): FilterGroup => ({
  ...group,
  kind: 'toggle',
})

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

/** Applied studios or magazines as remove links; `undefined` when none. */
export const companyGroup = (
  state: SearchUrlState,
  key: 'producer' | 'magazine',
  names: readonly string[] | undefined
): FilterGroup | undefined => {
  const ids = state[key]
  if (!ids?.length) return undefined
  return {
    name: key,
    label: key === 'producer' ? 'Studio' : 'Magazine',
    kind: 'links',
    options: [],
    links: ids.map((id, index) => ({
      label: names?.[index] ?? `#${id}`,
      href: buildSearchPath(removeSearchFacet(state, key, String(id))),
    })),
  }
}
