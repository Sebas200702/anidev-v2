/**
 * Active-filter chips of the search page: one per facet value, each linking
 * to the same search without it.
 *
 * @module domains/search/utils/search-links/chips
 */
import {
  SEARCH_FACET_NAMES,
  SEARCH_RESOLVED_FACET_FIELDS,
  SEARCH_SLUG_FACETS,
} from '@search/constants'
import type { ResolvedFacets } from '@search/services/search-facets'
import {
  buildSearchPath,
  getYearRangeLabel,
  type SearchUrlState,
} from '@search/utils/search-url'
import { getClosedLabel, getDecadeLabel, getMinLabel } from './chip-labels'
import { removeSearchFacet, type SearchScalarFacet } from './transitions'

/** One applied filter and the link that removes it. */
export interface SearchChip {
  /** Full label (`Score ≥ 8.5`), also used by the page metadata. */
  label: string
  href: string
  /** Facet the chip belongs to (`Studio`, `Format`), its prefix. */
  facet: string
  /** Short value shown after the prefix (`Madhouse`, `8.5+`). */
  value: string
}

const buildPathWithout = (
  state: SearchUrlState,
  key: Parameters<typeof removeSearchFacet>[1],
  value?: string
) => buildSearchPath(removeSearchFacet(state, key, value))

/**
 * Chips for every facet of `state`, in canonical key order (sort and page
 * are not filters and get none).
 *
 * @param labels - Stored names of the vocabulary-resolved facets
 */
export const buildSearchChips = (
  state: SearchUrlState,
  labels: ResolvedFacets
): SearchChip[] => {
  const { type } = state
  const slugChips = SEARCH_SLUG_FACETS.flatMap((key) =>
    (state[key] ?? []).map((slug, index) => {
      const field = SEARCH_RESOLVED_FACET_FIELDS[key]
      const resolved = field ? labels[field]?.[index] : undefined
      const label = resolved ?? getClosedLabel(type, key, slug)
      return {
        label,
        href: buildPathWithout(state, key, slug),
        facet: SEARCH_FACET_NAMES[key],
        value: label,
      }
    })
  )
  const idChips = (['producer', 'magazine'] as const).flatMap((key) =>
    (state[key] ?? []).map((id, index) => {
      const label =
        labels[key]?.[index] ??
        `${key === 'producer' ? 'Studio' : 'Magazine'} #${id}`
      return {
        label,
        href: buildPathWithout(state, key, String(id)),
        facet: SEARCH_FACET_NAMES[key],
        value: label,
      }
    })
  )
  const scalars: [SearchScalarFacet, unknown, () => string][] = [
    ['year', state.year, () => String(state.year)],
    [
      'yearRange',
      state.yearFrom ?? state.yearTo,
      () => getYearRangeLabel(state.yearFrom, state.yearTo) ?? '',
    ],
    [
      'season',
      state.season,
      () => getClosedLabel(type, 'season', `${state.season}`),
    ],
    ['decade', state.decade, () => getDecadeLabel(type, state.decade ?? 0)],
    ['scoreMin', state.scoreMin, () => `Score ≥ ${state.scoreMin}`],
    ['min', state.min, () => getMinLabel(type, state.min ?? 0)],
  ]
  const scalarChips = scalars
    .filter(([, value]) => value !== undefined)
    .map(([key, , label]) => ({
      label: label(),
      href: buildPathWithout(state, key),
      facet: SEARCH_FACET_NAMES[key],
      value: key === 'scoreMin' ? `${state.scoreMin}+` : label(),
    }))
  // Companies lead, as in the approved mockup: they narrow the most.
  return [...idChips, ...slugChips, ...scalarChips]
}
