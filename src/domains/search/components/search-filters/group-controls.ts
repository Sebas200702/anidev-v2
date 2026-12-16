/**
 * Builders of the compact filter controls: segments, switches, the score
 * slider and the applied-company links (the season · year pair lives in
 * `group-when.ts`).
 *
 * @module domains/search/components/search-filters/group-controls
 */
import { removeSearchFacet } from '@search/utils/search-links/transitions'
import {
  buildSearchPath,
  type SearchUrlKey,
  type SearchUrlState,
} from '@search/utils/search-url'
import { ANY_OPTION } from './constants'
import type { FilterGroup } from './types'

/**
 * A single numeric choice as a segment: `Any` plus each step as `N+`, the
 * current value added when it is not a step (a hand-written URL).
 */
export const buildNumberSegment = (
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
      { ...ANY_OPTION, isChecked: current == null },
      ...values
        .toSorted((a, b) => a - b)
        .map((value) => ({
          value: String(value),
          label: `${value}+`,
          isChecked: value === current,
        })),
    ],
  }
}

/** Minimum score as a 0–10 slider in half steps (0 = any score). */
export const buildScoreRange = (state: SearchUrlState): FilterGroup => ({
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
export const toSegmentGroup = (
  group: FilterGroup,
  anyLabel = 'Any'
): FilterGroup => {
  const checkedOptions = group.options.filter((option) => option.isChecked)
  return {
    ...group,
    kind: 'segment',
    options: [
      {
        ...ANY_OPTION,
        label: anyLabel,
        isChecked: checkedOptions.length !== 1,
      },
      ...group.options.map((option) => ({
        ...option,
        isChecked: checkedOptions.length === 1 && option.isChecked,
      })),
    ],
  }
}

/** Turns a one-option checks group into a switch. */
export const toToggleGroup = (group: FilterGroup): FilterGroup => ({
  ...group,
  kind: 'toggle',
})

/** Applied studios or magazines as remove links; `undefined` when none. */
export const buildCompanyGroup = (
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
