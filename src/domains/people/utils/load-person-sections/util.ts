/**
 * SSR loader of the secondary data of the person page.
 *
 * @module domains/people/utils/load-person-sections/util
 */
import { PEOPLE_OVERVIEW_LIMITS, PEOPLE_PAGE_SIZE } from '@people/constants'
import {
  peopleBackdropService,
  personService,
  personStatsService,
} from '@people/services'
import type { PersonProfile } from '@people/types'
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

const orEmpty = <T>(value: PersonListPage<T> | null): PersonListPage<T> =>
  value ?? EMPTY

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
 * @returns The sections; a failed source comes back empty so the section
 * disappears instead of failing the page
 */
export const loadPersonSections = async (
  { malId, counts }: PersonProfile,
  tab: string,
  page: number
): Promise<PersonSections> => {
  const isOverview = tab === 'overview'
  const size = isOverview ? PEOPLE_OVERVIEW_LIMITS.roles : PEOPLE_PAGE_SIZE
  const at = isOverview ? 1 : page
  const wantsVoices = counts.voices > 0 && (isOverview || tab === 'roles')
  const wantsCredits = isOverview || tab === 'credits'
  const hasAnime = counts.animeCredits > 0
  const [stats, voices, anime, manga, backdrop] = await Promise.allSettled([
    personStatsService.getStats(malId),
    wantsVoices
      ? personService.getVoices(malId, { page: at, limit: size })
      : Promise.resolve({ value: EMPTY }),
    wantsCredits && hasAnime
      ? personService.getCredits(malId, {
          page: at,
          limit: isOverview ? PEOPLE_OVERVIEW_LIMITS.credits : size,
          medium: 'anime',
        })
      : Promise.resolve({ value: EMPTY }),
    wantsCredits && counts.mangaCredits > 0 && (tab === 'credits' || !hasAnime)
      ? personService.getCredits(malId, {
          page: at,
          limit: isOverview ? PEOPLE_OVERVIEW_LIMITS.credits : size,
          medium: 'manga',
        })
      : Promise.resolve({ value: EMPTY }),
    peopleBackdropService.getPersonBackdropUrl(malId),
  ])
  return {
    stats: settle(stats, 'stats'),
    voices: orEmpty(settle(voices, 'voices')),
    animeCredits: orEmpty(settle(anime, 'anime-credits')),
    mangaCredits: orEmpty(settle(manga, 'manga-credits')),
    backdropUrl: backdrop.status === 'fulfilled' ? backdrop.value : undefined,
    page,
  }
}
