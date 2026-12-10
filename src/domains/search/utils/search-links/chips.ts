/**
 * Active-filter chips of the search page: one per facet value, each linking
 * to the same search without it.
 *
 * @module domains/search/utils/search-links/chips
 */
import type { ResolvedFacets } from '@search/services/search-facets'
import {
  buildSearchPath,
  type SearchSlugFacet,
  type SearchUrlState,
} from '@search/utils/search-url'
import { closedLabel, decadeLabel, minLabel } from './chip-labels'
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

/** Prefix of each facet's chips. */
const FACET_NAMES: Readonly<Record<string, string>> = {
  genre: 'Genre',
  status: 'Status',
  format: 'Format',
  demo: 'Demographic',
  role: 'Role',
  kind: 'Kind',
  lang: 'Language',
  listen: 'Listen on',
  producer: 'Studio',
  magazine: 'Magazine',
  year: 'Year',
  season: 'Season',
  decade: 'Decade',
  scoreMin: 'Score',
  min: 'Minimum',
}

/** Resolved field holding the stored names of each slug facet. */
const RESOLVED: Partial<Record<SearchSlugFacet, keyof ResolvedFacets>> = {
  genre: 'genre',
  status: 'status',
  format: 'type',
  demo: 'demographic',
  lang: 'language',
}

const SLUG_KEYS: readonly SearchSlugFacet[] = [
  'genre',
  'status',
  'format',
  'demo',
  'role',
  'kind',
  'lang',
  'listen',
]

const without = (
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
  const slugChips = SLUG_KEYS.flatMap((key) =>
    (state[key] ?? []).map((slug, index) => {
      const field = RESOLVED[key]
      const resolved = field ? labels[field]?.[index] : undefined
      const label = resolved ?? closedLabel(type, key, slug)
      return {
        label,
        href: without(state, key, slug),
        facet: FACET_NAMES[key],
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
        href: without(state, key, String(id)),
        facet: FACET_NAMES[key],
        value: label,
      }
    })
  )
  const scalars: [SearchScalarFacet, unknown, () => string][] = [
    ['year', state.year, () => String(state.year)],
    [
      'season',
      state.season,
      () => closedLabel(type, 'season', `${state.season}`),
    ],
    ['decade', state.decade, () => decadeLabel(type, state.decade ?? 0)],
    ['scoreMin', state.scoreMin, () => `Score ≥ ${state.scoreMin}`],
    ['min', state.min, () => minLabel(type, state.min ?? 0)],
  ]
  const scalarChips = scalars
    .filter(([, value]) => value !== undefined)
    .map(([key, , label]) => ({
      label: label(),
      href: without(state, key),
      facet: FACET_NAMES[key],
      value: key === 'scoreMin' ? `${state.scoreMin}+` : label(),
    }))
  // Companies lead, as in the approved mockup: they narrow the most.
  return [...idChips, ...slugChips, ...scalarChips]
}
