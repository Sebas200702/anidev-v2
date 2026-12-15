/**
 * SSR loader for the secondary data of the `/anime/[malId]/[slug]` page.
 *
 * @module domains/anime/utils/load-anime-detail-sections/util
 */
import {
  ANIME_DETAIL_EPISODES_LIMIT,
  ANIME_DETAIL_MEDIA_LIMIT,
} from '@anime/constants'
import { animeEpisodesService } from '@anime/services/anime-episodes'
import { animeCharacterService } from '@anime/services/anime-characters'
import { animeFullService } from '@anime/services/anime-full'
import { animeMediaService } from '@anime/services/anime-media'
import { animeRelatedService } from '@anime/services/anime-related'
import { animeStaffService } from '@anime/services/anime-staff'
import { animeTimelineService } from '@anime/services/anime-timeline'
import { animeWatchOrderService } from '@anime/services/anime-watch-order'
import type { AnimeTimelineOrder } from '@anime/types'
import { logger } from '@utils/logger-util'
import { collectRelatedIds, pairRelatedCards } from './related'
import type { AnimeDetailSections } from './types'

const settle = <T>(result: PromiseSettledResult<T>, section: string) => {
  if (result.status === 'fulfilled') return result.value
  logger.warn(
    { err: result.reason, section },
    'anime detail section unavailable'
  )
  return null
}

/**
 * Loads the full aggregate plus episodes, characters, staff, media and the
 * franchise watch order in parallel, then
 * the related-work cards (their ids come from the aggregate).
 *
 * @param malId - Validated MyAnimeList identifier
 * @param timelineOrder - Order of the timeline's main path (default `release`)
 * @returns The sections, or `null` when the full aggregate is unavailable
 *
 * @remarks
 * The full aggregate is required: without it the page has no metadata to
 * render, so the caller degrades to 503. Characters, staff and media are
 * secondary, and so are related cards and the watch order (which hides on
 * failure, as `[]`): a failure is logged and the section
 * comes back `null`, which
 * hides it instead of failing the page.
 */
export const loadAnimeDetailSections = async (
  malId: number,
  timelineOrder: AnimeTimelineOrder = 'release'
): Promise<AnimeDetailSections | null> => {
  const [full, characters, staff, media, episodes, watchOrder, timeline] =
    await Promise.allSettled([
      animeFullService.getAnimeFullByMalId(malId),
      animeCharacterService.getAnimeCharacters(malId),
      animeStaffService.getAnimeStaff(malId),
      animeMediaService.getMediaPage({
        malId,
        page: 1,
        limit: ANIME_DETAIL_MEDIA_LIMIT,
      }),
      animeEpisodesService.getEpisodes({
        malId,
        page: 1,
        limit: ANIME_DETAIL_EPISODES_LIMIT,
      }),
      animeWatchOrderService.getWatchOrder(malId),
      animeTimelineService.getTimeline(malId, timelineOrder),
    ])

  const fullValue = settle(full, 'full')
  if (!fullValue) return null

  const labels = collectRelatedIds(fullValue.value.relations)
  const [cards] = await Promise.allSettled([
    animeRelatedService.getRelatedCards([...labels.keys()]),
  ])
  const relatedCards = settle(cards, 'related')

  return {
    full: fullValue.value,
    episodes: settle(episodes, 'episodes')?.value ?? null,
    characters: settle(characters, 'characters')?.value ?? null,
    staff: settle(staff, 'staff')?.value ?? null,
    media: settle(media, 'media')?.value.list ?? null,
    related: relatedCards ? pairRelatedCards(labels, relatedCards) : null,
    watchOrder: settle(watchOrder, 'watch-order') ?? [],
    timeline: settle(timeline, 'timeline') ?? {
      main: [],
      branches: [],
      order: { active: 'release', storyAvailable: false },
    },
  }
}
