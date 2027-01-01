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
import { animeSourceMangaService } from '@anime/services/anime-source-manga'
import { animeStaffService } from '@anime/services/anime-staff'
import { animeTimelineService } from '@anime/services/anime-timeline'
import type { AnimeTimelineOrder } from '@anime/types'
import type { AnimeDetailTab } from '@anime/utils/anime-detail-tab'
import { markLoadFailure, markRejected } from '@lib/observability/load-failure'
import { logger } from '@utils/logger-util'
import { collectRelatedIds, pairRelatedCards } from './related'
import { TAB_SECTIONS, type DetailSectionKey } from './tab-sections'
import type { AnimeDetailSections } from './types'

/**
 * The page resolved the anime before calling the loader, so the services skip
 * their existence check (one query each on a cold render).
 */
const ANIME_KNOWN = { animeKnown: true } as const

const settle = <T>(result: PromiseSettledResult<T>, section: string) => {
  if (result.status === 'fulfilled') return result.value
  logger.warn(
    { err: result.reason, section },
    'anime detail section unavailable'
  )
  return null
}

/**
 * Loads the full aggregate plus episodes, characters, staff, media, the
 * franchise timeline, the related-work cards and the source manga, all
 * started together.
 *
 * @param malId - Validated MyAnimeList identifier
 * @param timelineOrder - Order of the timeline's main path (default `release`)
 * @param tab - Load only what this tab's panel renders (default: everything)
 * @param episodesPage - 1-based page of the Episodes tab
 * @returns The sections, or `null` when the full aggregate is unavailable
 *
 * @remarks
 * The full aggregate is required: without it the page has no metadata to
 * render, so the caller degrades to 503. Everything else is secondary: a
 * failure is logged and the section comes back `null` (an empty timeline for
 * the timeline), which hides it instead of failing the page.
 *
 * With `tab`, only the sections that tab renders are loaded (see
 * {@link TAB_SECTIONS}); the rest come back `null` and the source manga is
 * skipped, since the tab panel renders neither. Use it only where the tab bar
 * is not rendered (the partial route): the bar decides which tabs exist from
 * every section, so the full page omits `tab`.
 *
 * Related cards and the source manga need the aggregate (relation ids and the
 * `source` field), so they chain off its promise: they start the moment it
 * resolves while the other sections are still running, not after all of them.
 */
export const loadAnimeDetailSections = async (
  malId: number,
  timelineOrder: AnimeTimelineOrder = 'release',
  tab?: AnimeDetailTab,
  episodesPage = 1,
  episodesOrder?: 'newest',
  episodesSize: number = ANIME_DETAIL_EPISODES_LIMIT
): Promise<AnimeDetailSections | null> => {
  const wanted = tab ? new Set(TAB_SECTIONS[tab]) : null
  const load = <T>(
    key: DetailSectionKey,
    run: () => Promise<T>
  ): Promise<T | null> =>
    !wanted || wanted.has(key) ? run() : Promise.resolve(null)
  const fullPromise = animeFullService.getAnimeFullByMalId(malId)
  const relatedPromise = load('related', () =>
    fullPromise.then(async ({ value }) => {
      const labels = collectRelatedIds(value.relations)
      const cards = await animeRelatedService.getRelatedCardsFor(malId, [
        ...labels.keys(),
      ])
      return pairRelatedCards(labels, cards)
    })
  )
  const sourceMangaPromise = fullPromise.then(({ value }) =>
    !wanted && /manga/i.test(value.source ?? '')
      ? animeSourceMangaService.findSourceManga(malId)
      : null
  )
  const results = await Promise.allSettled([
    fullPromise,
    load('characters', () =>
      animeCharacterService.getAnimeCharacters(malId, ANIME_KNOWN)
    ),
    load('staff', () => animeStaffService.getAnimeStaff(malId, ANIME_KNOWN)),
    load('media', () =>
      animeMediaService.getMediaPage({
        malId,
        page: 1,
        limit: ANIME_DETAIL_MEDIA_LIMIT,
        ...ANIME_KNOWN,
      })
    ),
    load('episodes', () =>
      animeEpisodesService.getEpisodes({
        malId,
        page: episodesPage,
        limit: episodesSize,
        ...(episodesOrder && { order: episodesOrder }),
        ...ANIME_KNOWN,
      })
    ),
    load('timeline', () =>
      animeTimelineService.getTimeline(malId, timelineOrder)
    ),
    relatedPromise,
    sourceMangaPromise,
  ])
  markRejected(results)
  const [full, characters, staff, media, episodes, timeline, related, manga] =
    results

  const fullValue = settle(full, 'full')
  if (!fullValue) return null
  // Stale or assembled without its music.
  if (fullValue.isStale) markLoadFailure(undefined)
  return {
    full: fullValue.value,
    episodes: settle(episodes, 'episodes')?.value ?? null,
    ...(episodesPage > 1 && { episodesPage }),
    ...(episodesOrder && { episodesOrder }),
    characters: settle(characters, 'characters')?.value ?? null,
    staff: settle(staff, 'staff')?.value ?? null,
    media: settle(media, 'media')?.value.list ?? null,
    related: settle(related, 'related'),
    sourceManga: settle(manga, 'source-manga'),
    timeline: settle(timeline, 'timeline') ?? {
      main: [],
      branches: [],
      order: { active: 'release', storyAvailable: false },
    },
  }
}
