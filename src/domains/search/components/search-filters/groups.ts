/**
 * Which filters each catalog's panel shows, with their current values.
 *
 * @module domains/search/components/search-filters/groups
 * @remarks
 * Pure: the panel component only draws these groups. Every group submits
 * under its URL key, so the GET form lands on the canonical path through
 * the route's query-string reader. Order follows the approved mockup:
 * sort, the applied company, then the catalog's facets.
 */
import { PEOPLE_DUB_LANGUAGES } from '@people/constants'
import type { ResolvedFacets } from '@search/services/search-facets'
import type { SearchUrlState } from '@search/utils/search-url'
import { withClear } from './group-clear'
import {
  buildNumberSegment,
  toSegmentGroup,
  toToggleGroup,
} from './group-controls'
import { buildPublishedGroup } from './group-when'
import { buildYearRangeGroup } from './group-year-range'
import {
  buildClosedChecksGroup,
  buildDecadeGroup,
  buildLongChecksGroup,
} from './group-helpers'
import { buildTitleGroups } from './group-titles'
import type { FilterGroup, FilterVocabulary } from './types'

const buildCatalogGroups = (
  state: SearchUrlState,
  vocabulary: FilterVocabulary,
  labels: ResolvedFacets
): (FilterGroup | undefined)[] => {
  switch (state.type) {
    case 'all':
      return []
    case 'anime':
    case 'manga':
      return buildTitleGroups(state, vocabulary, labels)
    case 'music':
      return [
        toSegmentGroup(buildClosedChecksGroup(state, 'format', 'Type'), 'All'),
        buildClosedChecksGroup(state, 'listen', 'Listen on'),
        { ...buildPublishedGroup(state, 1960), label: 'Year' },
        buildYearRangeGroup(state, 1960),
      ]
    case 'artists':
      return [
        buildClosedChecksGroup(state, 'format', 'Sings'),
        buildNumberSegment('min', 'Songs', state.min, [5, 10, 20]),
        buildClosedChecksGroup(state, 'listen', 'Listen on'),
      ]
    case 'characters':
      return [
        toSegmentGroup(buildClosedChecksGroup(state, 'role', 'Role')),
        buildLongChecksGroup(state, 'lang', 'Voiced in', PEOPLE_DUB_LANGUAGES),
      ]
    case 'staff':
      return [
        toSegmentGroup(buildClosedChecksGroup(state, 'kind', 'Kind')),
        buildLongChecksGroup(
          state,
          'lang',
          'Dub language',
          PEOPLE_DUB_LANGUAGES
        ),
        buildDecadeGroup('decade', 'Born in', state.decade, 1930),
      ]
    case 'studios':
      return [
        buildClosedChecksGroup(state, 'role', 'Credited as'),
        buildNumberSegment('min', 'Titles', state.min, [10, 50, 100]),
        buildDecadeGroup('decade', 'Founded in', state.decade, 1910),
      ]
    case 'magazines':
      return [
        toToggleGroup(
          buildClosedChecksGroup(state, 'status', 'Running series')
        ),
        buildNumberSegment('min', 'Titles', state.min, [10, 50, 100]),
      ]
  }
}

/** Adds the catalog-wide count of each option, when known. */
const withCounts = (
  group: FilterGroup,
  counts: Record<string, number> | undefined
): FilterGroup =>
  counts
    ? {
        ...group,
        options: group.options.map((option) =>
          counts[option.value] === undefined
            ? option
            : { ...option, count: counts[option.value] }
        ),
      }
    : group

/** Filter groups of `state`'s catalog; none for the grouped `all` page. */
export const buildFilterGroups = (
  state: SearchUrlState,
  vocabulary: FilterVocabulary,
  labels: ResolvedFacets = {}
): FilterGroup[] => {
  const groups = buildCatalogGroups(state, vocabulary, labels).filter(
    (group): group is FilterGroup => !!group
  )
  if (!groups.length) return []
  return groups.map((group) =>
    withCounts(withClear(state, group), vocabulary.counts?.[group.name])
  )
}
