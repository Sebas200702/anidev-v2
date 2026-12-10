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
import { ANIME_STATUSES } from '@anime/constants'
import { PEOPLE_DUB_LANGUAGES } from '@people/constants'
import {
  SEARCH_ANIME_FORMATS,
  SEARCH_MANGA_FORMATS,
  SEARCH_MANGA_STATUSES,
} from '@search/constants'
import type { ResolvedFacets } from '@search/services/search-facets'
import type { SearchUrlState } from '@search/utils/search-url'
import { withClear } from './group-clear'
import {
  asSegment,
  asToggle,
  companyGroup,
  numberSegment,
  scoreRange,
} from './group-controls'
import { whenGroup } from './group-when'
import { checks, closed, decadeOptions } from './group-helpers'
import type { FilterGroup, FilterVocabulary } from './types'

const titleGroups = (
  state: SearchUrlState,
  { genres, demographics }: FilterVocabulary,
  labels: ResolvedFacets
): (FilterGroup | undefined)[] => {
  const isAnime = state.type === 'anime'
  return [
    isAnime
      ? companyGroup(state, 'producer', labels.producer)
      : companyGroup(state, 'magazine', labels.magazine),
    checks(
      state,
      'format',
      'Format',
      isAnime ? SEARCH_ANIME_FORMATS : SEARCH_MANGA_FORMATS
    ),
    checks(
      state,
      'status',
      'Status',
      isAnime ? ANIME_STATUSES : SEARCH_MANGA_STATUSES
    ),
    scoreRange(state),
    checks(state, 'genre', 'Genres', genres, true),
    checks(state, 'demo', 'Demographic', demographics),
    whenGroup(state, isAnime),
  ]
}

const catalogGroups = (
  state: SearchUrlState,
  vocabulary: FilterVocabulary,
  labels: ResolvedFacets
): (FilterGroup | undefined)[] => {
  switch (state.type) {
    case 'all':
      return []
    case 'anime':
    case 'manga':
      return titleGroups(state, vocabulary, labels)
    case 'music':
      return [
        asSegment(
          checks(state, 'format', 'Type', closed(state, 'format')),
          'All'
        ),
        checks(state, 'listen', 'Listen on', closed(state, 'listen')),
        { ...whenGroup(state, false, 1960), label: 'Year' },
      ]
    case 'artists':
      return [
        checks(state, 'format', 'Sings', closed(state, 'format')),
        numberSegment('min', 'Songs', state.min, [5, 10, 20]),
        checks(state, 'listen', 'Listen on', closed(state, 'listen')),
      ]
    case 'characters':
      return [
        asSegment(checks(state, 'role', 'Role', closed(state, 'role'))),
        checks(state, 'lang', 'Voiced in', PEOPLE_DUB_LANGUAGES, true),
      ]
    case 'staff':
      return [
        asSegment(checks(state, 'kind', 'Kind', closed(state, 'kind'))),
        checks(state, 'lang', 'Dub language', PEOPLE_DUB_LANGUAGES, true),
        decadeOptions('decade', 'Born in', state.decade, 1930),
      ]
    case 'studios':
      return [
        checks(state, 'role', 'Credited as', closed(state, 'role')),
        numberSegment('min', 'Titles', state.min, [10, 50, 100]),
        decadeOptions('decade', 'Founded in', state.decade, 1910),
      ]
    case 'magazines':
      return [
        asToggle(
          checks(state, 'status', 'Running series', closed(state, 'status'))
        ),
        numberSegment('min', 'Titles', state.min, [10, 50, 100]),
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
  const groups = catalogGroups(state, vocabulary, labels).filter(
    (group): group is FilterGroup => !!group
  )
  if (!groups.length) return []
  return groups.map((group) =>
    withCounts(withClear(state, group), vocabulary.counts?.[group.name])
  )
}
