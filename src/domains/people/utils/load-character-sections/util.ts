/**
 * SSR loader of the secondary data of the character page.
 *
 * @module domains/people/utils/load-character-sections/util
 */
import { PEOPLE_OVERVIEW_LIMITS, PEOPLE_PAGE_SIZE } from '@people/constants'
import {
  characterService,
  peopleBackdropService,
  peopleMediaService,
} from '@people/services'
import { markRejected } from '@lib/observability/load-failure'
import { logger } from '@utils/logger-util'
import type { CharacterSections } from './types'

const settle = <T>(
  result: PromiseSettledResult<{ value: T } | undefined>,
  section: string
) => {
  if (result.status === 'fulfilled') return result.value?.value ?? null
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
  page: number,
  pageSize: number = PEOPLE_PAGE_SIZE
): Promise<CharacterSections> => {
  const isTab = tab === 'appearances'
  // The first page of the appearances tab already carries the total and the
  // leading role, so the overview head is only a second fetch past page 1.
  const needsHead = !isTab || page > 1
  const results = await Promise.allSettled([
    needsHead
      ? characterService.getAppearances(malId, {
          page: 1,
          limit: PEOPLE_OVERVIEW_LIMITS.appearances,
        })
      : Promise.resolve(undefined),
    isTab
      ? characterService.getAppearances(malId, {
          page,
          limit: pageSize,
        })
      : Promise.resolve(undefined),
    characterService.getAppearanceCounts(malId),
    peopleBackdropService.getCharacterBackdropUrl(malId),
    peopleMediaService.getGallery('character', malId),
  ])
  markRejected(results)
  const [head, list, counts, backdrop, media] = results
  const full =
    list.status === 'fulfilled' && list.value ? list.value.value : null
  if (list.status === 'rejected' && !needsHead) {
    logger.warn(
      { err: list.reason, section: 'appearances' },
      'character section unavailable'
    )
  }
  const summary = needsHead ? settle(head, 'appearances') : full
  const shown = isTab ? full : summary
  return {
    appearances: shown?.list ?? [],
    total: summary?.total ?? 0,
    role: summary?.list[0]?.role,
    counts: settle(counts, 'appearance-counts'),
    backdropUrl: backdrop.status === 'fulfilled' ? backdrop.value : undefined,
    media: settle(media, 'media') ?? [],
    page,
  }
}
