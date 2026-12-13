/**
 * SSR loader of the secondary data of the character page.
 *
 * @module domains/people/utils/load-character-sections/util
 */
import { PEOPLE_OVERVIEW_LIMITS, PEOPLE_PAGE_SIZE } from '@people/constants'
import { characterService, peopleBackdropService } from '@people/services'
import { logger } from '@utils/logger-util'
import type { CharacterSections } from './types'

const settle = <T>(
  result: PromiseSettledResult<{ value: T }>,
  section: string
) => {
  if (result.status === 'fulfilled') return result.value.value
  logger.warn({ err: result.reason, section }, 'character section unavailable')
  return null
}

/**
 * Loads what the character page shows besides the profile: the appearances
 * (the first few for Overview and the tab bar, one full page on the
 * Appearances tab) and the per-medium counts of the hero.
 *
 * @param malId - Validated MyAnimeList character id
 * @param tab - Active tab
 * @param page - 1-based page of the Appearances tab
 * @returns The sections; a failed source comes back empty so the section and
 * its tab disappear instead of failing the page
 */
export const loadCharacterSections = async (
  malId: number,
  tab: string,
  page: number
): Promise<CharacterSections> => {
  const isTab = tab === 'appearances'
  const [head, list, counts, backdrop] = await Promise.allSettled([
    characterService.getAppearances(malId, {
      page: 1,
      limit: PEOPLE_OVERVIEW_LIMITS.appearances,
    }),
    isTab
      ? characterService.getAppearances(malId, {
          page,
          limit: PEOPLE_PAGE_SIZE,
        })
      : Promise.resolve(undefined),
    characterService.getAppearanceCounts(malId),
    peopleBackdropService.getCharacterBackdropUrl(malId),
  ])
  const summary = settle(head, 'appearances')
  const full =
    list.status === 'fulfilled' && list.value ? list.value.value : null
  const shown = isTab ? full : summary
  return {
    appearances: shown?.list ?? [],
    total: summary?.total ?? 0,
    role: summary?.list[0]?.role,
    counts: settle(counts, 'appearance-counts'),
    backdropUrl: backdrop.status === 'fulfilled' ? backdrop.value : undefined,
    page,
  }
}
