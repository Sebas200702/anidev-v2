/**
 * SSR loader of the secondary data of the person page.
 *
 * @module domains/people/utils/load-person-sections/util
 */
import { PEOPLE_OVERVIEW_LIMITS, PEOPLE_PAGE_SIZE } from '@people/constants'
import {
  peopleBackdropService,
  peopleMediaService,
  personService,
  personStatsService,
} from '@people/services'
import type { PersonProfile } from '@people/types'
import type { PersonFilter } from '@people/utils/person-filter'
import { markRejected } from '@lib/observability/load-failure'
import { logger } from '@utils/logger-util'
import { getFilteredTotal, loadFiltered, planLoads } from './load-plan'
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

const orEmpty = <T>(value: PersonListPage<T> | null): PersonListPage<T> =>
  value ?? EMPTY

const listOf = <T>(value: T[] | null): T[] => value ?? []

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
  filter?: PersonFilter,
  pageSize: number = PEOPLE_PAGE_SIZE
): Promise<PersonSections> => {
  const isOverview = tab === 'overview'
  const size = isOverview ? PEOPLE_OVERVIEW_LIMITS.roles : pageSize
  const at = isOverview ? 1 : page
  const active = isOverview ? undefined : filter
  const isFiltered = active !== undefined
  const wants = planLoads(counts, tab, isFiltered)
  const results = await Promise.allSettled([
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
    peopleMediaService.getGallery('staff', malId),
    active
      ? loadFiltered(malId, active, page, pageSize)
      : Promise.resolve({ value: [] }),
  ])
  markRejected(results)
  const [stats, voices, anime, manga, backdrop, media, filtered] = results
  const statsValue = settle(stats, 'stats')
  const list = listOf(settle(filtered, 'filtered-list'))
  return {
    stats: statsValue,
    voices: orEmpty(settle(voices, 'voices')),
    animeCredits: orEmpty(settle(anime, 'anime-credits')),
    mangaCredits: orEmpty(settle(manga, 'manga-credits')),
    backdropUrl: backdrop.status === 'fulfilled' ? backdrop.value : undefined,
    media: listOf(settle(media, 'media')),
    page,
    filtered: active && {
      filter: active,
      list,
      total: Math.max(
        getFilteredTotal(statsValue, active),
        list.length === 0 ? 0 : (page - 1) * pageSize + list.length
      ),
    },
  }
}
