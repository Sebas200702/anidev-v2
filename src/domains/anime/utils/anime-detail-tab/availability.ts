/**
 * Which detail tabs have content for an anime.
 *
 * @module domains/anime/utils/anime-detail-tab/availability
 */
import type { AnimeTimeline } from '@anime/types'
import type { AnimeDetailSections } from '@anime/utils/load-anime-detail-sections'
import { ANIME_DETAIL_TAB_LABELS, ANIME_DETAIL_TABS } from './constants'
import type { AnimeDetailTab, AnimeDetailTabLink } from './types'

/**
 * Whether a timeline has anything to show: a main path of two or more titles
 * or at least one branch. `undefined` (failed or not loaded) counts as empty.
 */
export const hasAnimeTimeline = (
  timeline: AnimeTimeline | undefined
): boolean =>
  Boolean(
    timeline && (timeline.main.length >= 2 || timeline.branches.length > 0)
  )

/**
 * Tabs that have content, in nav order. Overview is always available: it is
 * the bare detail page.
 *
 * @param sections - Loaded detail sections (`null` source = failed)
 */
export const getAvailableTabs = ({
  full,
  timeline,
  episodes,
  characters,
  staff,
  media,
  related,
}: Omit<AnimeDetailSections, 'timeline' | 'sourceManga'> & {
  timeline?: AnimeTimeline
}): AnimeDetailTabLink[] => {
  const { openings, endings } = full.music
  const hasData: Record<AnimeDetailTab, boolean> = {
    overview: true,
    timeline: hasAnimeTimeline(timeline),
    episodes: Boolean(episodes?.list.length),
    characters: Boolean(characters?.length),
    staff: Boolean(staff?.length),
    music: openings.length + endings.length > 0,
    media: Boolean(media?.length),
    related: Boolean(related?.length),
  }
  return ANIME_DETAIL_TABS.filter((tab) => hasData[tab]).map((id) => ({
    id,
    label: ANIME_DETAIL_TAB_LABELS[id],
  }))
}

/** Whether `tab` is among the available tabs. */
export const isAnimeTabAvailable = (
  tab: AnimeDetailTab,
  tabs: AnimeDetailTabLink[]
): boolean => tabs.some(({ id }) => id === tab)
