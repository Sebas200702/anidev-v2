/**
 * Which sections a detail-page tab draws, and how much of each.
 *
 * @module domains/anime/components/anime-details/panel-view
 */
import { mapAnimeTrailerToMediaItem } from '@anime/mappers/trailer-media-item'
import {
  type AnimeDetailTab,
  buildAnimeTabHref,
  hasAnimeTimeline,
  OVERVIEW_PHONE_LIMITS,
  OVERVIEW_SUMMARY_LIMITS,
} from '@anime/utils/anime-detail-tab'
import { filterOverviewRelated } from './overview-related'
import type { AnimeDetailPanelProps } from './types'

/** Derives the panel's section flags, limits and links from its props. */
export const buildPanelView = ({
  tab,
  details,
  full,
  characters,
  staff,
  media,
  related,
  timeline,
}: AnimeDetailPanelProps) => {
  const isOverview = tab === 'overview'
  const shows = (section: AnimeDetailTab) => isOverview || tab === section
  const limitOf = (section: keyof typeof OVERVIEW_SUMMARY_LIMITS) =>
    isOverview ? OVERVIEW_SUMMARY_LIMITS[section] : undefined
  const phoneOf = <S extends keyof typeof OVERVIEW_PHONE_LIMITS>(section: S) =>
    isOverview ? OVERVIEW_PHONE_LIMITS[section] : undefined
  const hrefOf = (section: AnimeDetailTab) =>
    isOverview ? buildAnimeTabHref({ ...details, tab: section }) : undefined
  const trailer = isOverview
    ? mapAnimeTrailerToMediaItem({
        animeTitle: details.title,
        artworkUrl: details.bannerImageUrl || details.imageUrl,
        youtubeId: full.trailerYoutubeId,
      })
    : undefined
  const overviewRelated = filterOverviewRelated(
    related ?? [],
    isOverview ? timeline : undefined
  )
  const relatedShown = shows('related') ? overviewRelated : []
  const hasMusic = full.music.openings.length + full.music.endings.length > 0
  const hasSynopsis = Boolean(full.synopsis?.trim())
  const hasOrder = Boolean(timeline && hasAnimeTimeline(timeline))
  const isBare =
    isOverview &&
    ![
      hasSynopsis,
      hasOrder,
      trailer,
      characters?.length,
      relatedShown.length,
      staff?.length,
      media?.length,
      hasMusic,
    ].some(Boolean)
  return {
    isOverview,
    shows,
    limitOf,
    phoneOf,
    hrefOf,
    trailer,
    relatedShown,
    hasMusic,
    hasSynopsis,
    isBare,
  }
}
