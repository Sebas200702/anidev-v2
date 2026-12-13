/**
 * SSR loader of the secondary data of the person page.
 *
 * @module domains/people/utils/load-person-sections/util
 */
import { PEOPLE_OVERVIEW_LIMITS, PEOPLE_PAGE_SIZE } from '@people/constants'
import {
  peopleBackdropService,
  personDecadeService,
  personPositionService,
  personService,
  personStatsService,
} from '@people/services'
import type { PersonProfile } from '@people/types'
import type { PersonFilter } from '@people/utils/person-filter'
import { logger } from '@utils/logger-util'
import type { PersonListPage, PersonSections } from './types'

const EMPTY = { list: [], total: 0 }

const settle = <T>(
  result: PromiseSettledResult<{ value: T }>,
  name: string
) => {
  if (result.status === 'fulfilled') return result.value.value
  logger.warn(
    { err: result.reason, section: name },
    'person section unavailable'
  )
  return null
}

const loadFiltered = (malId: number, filter: PersonFilter, page: number) => {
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
const getFilteredTotal = (
  stats: PersonSections['stats'],
  filter: PersonFilter
): number =>
  filter.kind === 'decade'
    ? (stats?.animeByDecade.find(({ decade }) => decade === filter.decade)
        ?.count ?? 0)
    : (stats?.positions.find(({ name }) => name === filter.position)?.count ??
      0)

const orEmpty = <T>(value: PersonListPage<T> | null): PersonListPage<T> =>
  value ?? EMPTY

/** Which paged sources the active tab needs. */
const planLoads = (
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

/**
 * Loads what the person page shows besides the profile, only what the active
 * tab needs: Overview gets the best known roles and the latest anime credits;
 * Credits one page of each medium; Roles one page of voice roles. The stats
 * (positions, decades, languages, aliases) feed the hero and aside of every
 * tab.
 *
 * @param profile - The loaded person
 * @param tab - Active tab
 * @param page - 1-based page of the active full tab
 * @param filter - Decade or position the active tab is narrowed to: its
 * page of works replaces the tab's usual lists
 * @returns The sections; a failed source comes back empty so the section
 * disappears instead of failing the page
 */
export const loadPersonSections = async (
  { malId, counts }: PersonProfile,
  tab: string,
  page: number,
  filter?: PersonFilter
): Promise<PersonSections> => {
  const isOverview = tab === 'overview'
  const size = isOverview ? PEOPLE_OVERVIEW_LIMITS.roles : PEOPLE_PAGE_SIZE
  const at = isOverview ? 1 : page
  const active = isOverview ? undefined : filter
  const isFiltered = active !== undefined
  const wants = planLoads(counts, tab, isFiltered)
  const [stats, voices, anime, manga, backdrop, filtered] =
    await Promise.allSettled([
      personStatsService.getStats(malId),
      wants.voices
        ? personService.getVoices(malId, { page: at, limit: size })
        : Promise.resolve({ value: EMPTY }),
      wants.anime
        ? personService.getCredits(malId, {
            page: at,
            limit: isOverview ? PEOPLE_OVERVIEW_LIMITS.credits : size,
            medium: 'anime',
          })
        : Promise.resolve({ value: EMPTY }),
      wants.manga
        ? personService.getCredits(malId, {
            page: at,
            limit: isOverview ? PEOPLE_OVERVIEW_LIMITS.credits : size,
            medium: 'manga',
          })
        : Promise.resolve({ value: EMPTY }),
      peopleBackdropService.getPersonBackdropUrl(malId),
      active
        ? loadFiltered(malId, active, page)
        : Promise.resolve({ value: [] }),
    ])
  const statsValue = settle(stats, 'stats')
  const list = settle(filtered, 'filtered-list') ?? []
  return {
    stats: statsValue,
    voices: orEmpty(settle(voices, 'voices')),
    animeCredits: orEmpty(settle(anime, 'anime-credits')),
    mangaCredits: orEmpty(settle(manga, 'manga-credits')),
    backdropUrl: backdrop.status === 'fulfilled' ? backdrop.value : undefined,
    page,
    filtered: active && {
      filter: active,
      list,
      total: Math.max(
        getFilteredTotal(statsValue, active),
        list.length === 0 ? 0 : (page - 1) * PEOPLE_PAGE_SIZE + list.length
      ),
    },
  }
}
