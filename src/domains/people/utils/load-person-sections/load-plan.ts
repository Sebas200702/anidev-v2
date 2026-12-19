/**
 * Load planning for the person page: which sources a tab needs and the
 * narrowed (decade/position) lookups.
 *
 * @module domains/people/utils/load-person-sections/load-plan
 */
import { PEOPLE_PAGE_SIZE } from '@people/constants'
import { personDecadeService, personPositionService } from '@people/services'
import type { PersonProfile } from '@people/types'
import type { PersonFilter } from '@people/utils/person-filter'
import type { PersonSections } from './types'

export const loadFiltered = (
  malId: number,
  filter: PersonFilter,
  page: number
) => {
  const offset = (page - 1) * PEOPLE_PAGE_SIZE
  return filter.kind === 'decade'
    ? personDecadeService.getAnime(
        malId,
        filter.decade,
        PEOPLE_PAGE_SIZE,
        offset
      )
    : personPositionService.getCredits(
        malId,
        filter.position,
        PEOPLE_PAGE_SIZE,
        offset
      )
}

/** Size of the whole filtered list, from the aggregates the chart counted. */
export const getFilteredTotal = (
  stats: PersonSections['stats'],
  filter: PersonFilter
): number =>
  filter.kind === 'decade'
    ? (stats?.animeByDecade.find(({ decade }) => decade === filter.decade)
        ?.count ?? 0)
    : (stats?.positions.find(({ name }) => name === filter.position)?.count ??
      0)

/** Which paged sources the active tab needs. */
export const planLoads = (
  counts: PersonProfile['counts'],
  tab: string,
  isFiltered: boolean
) => {
  const isOverview = tab === 'overview'
  const hasAnime = counts.animeCredits > 0
  const wantsCredits = !isFiltered && (isOverview || tab === 'credits')
  return {
    voices: !isFiltered && counts.voices > 0 && (isOverview || tab === 'roles'),
    anime: wantsCredits && hasAnime,
    manga:
      wantsCredits &&
      counts.mangaCredits > 0 &&
      (tab === 'credits' || !hasAnime),
  }
}
