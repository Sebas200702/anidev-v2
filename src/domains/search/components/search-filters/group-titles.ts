/**
 * Filter groups of the title catalogs (anime, manga).
 *
 * @module domains/search/components/search-filters/group-titles
 */
import { ANIME_STATUSES } from '@anime/constants'
import {
  SEARCH_ANIME_FORMATS,
  SEARCH_MANGA_FORMATS,
  SEARCH_MANGA_STATUSES,
} from '@search/constants'
import type { ResolvedFacets } from '@search/services/search-facets'
import type { SearchUrlState } from '@search/utils/search-url'
import { buildCompanyGroup, buildScoreRange } from './group-controls'
import { buildChecksGroup, buildLongChecksGroup } from './group-helpers'
import { buildPublishedGroup, buildSeasonYearGroup } from './group-when'
import { buildYearRangeGroup } from './group-year-range'
import type { FilterGroup, FilterVocabulary } from './types'

/**
 * Company, format, status, score, genres, demographic and when — the
 * anime and manga panels.
 */
export const buildTitleGroups = (
  state: SearchUrlState,
  { genres, demographics }: FilterVocabulary,
  labels: ResolvedFacets
): (FilterGroup | undefined)[] => {
  const isAnime = state.type === 'anime'
  return [
    isAnime
      ? buildCompanyGroup(state, 'producer', labels.producer)
      : buildCompanyGroup(state, 'magazine', labels.magazine),
    buildChecksGroup(
      state,
      'format',
      'Format',
      isAnime ? SEARCH_ANIME_FORMATS : SEARCH_MANGA_FORMATS
    ),
    buildChecksGroup(
      state,
      'status',
      'Status',
      isAnime ? ANIME_STATUSES : SEARCH_MANGA_STATUSES
    ),
    buildScoreRange(state),
    buildLongChecksGroup(state, 'genre', 'Genres', genres),
    buildChecksGroup(state, 'demo', 'Demographic', demographics),
    isAnime ? buildSeasonYearGroup(state) : buildPublishedGroup(state),
    buildYearRangeGroup(state),
  ]
}
