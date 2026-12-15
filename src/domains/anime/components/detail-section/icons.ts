/**
 * Icon per detail-page tab.
 *
 * @module domains/anime/components/detail-section/icons
 */
import type { AnimeDetailTab } from '@anime/utils/anime-detail-tab'
import {
  IconHierarchy,
  IconTimeline,
  IconMovie,
  IconPlayerPlay,
  IconMusic,
  IconNotebook,
  IconPhoto,
  IconUsersGroup,
  type TablerIcon,
} from '@tabler/icons-react'

/** Glyph shown before each tab label. */
const DETAIL_SECTION_ICONS: Record<AnimeDetailTab, TablerIcon> = {
  overview: IconNotebook,
  timeline: IconTimeline,
  episodes: IconPlayerPlay,
  characters: IconUsersGroup,
  staff: IconMovie,
  music: IconMusic,
  media: IconPhoto,
  related: IconHierarchy,
}

/**
 * The icon for a section id, when it has one.
 *
 * @param id - Section or tab id
 */
export const getDetailSectionIcon = (id: string): TablerIcon | undefined =>
  DETAIL_SECTION_ICONS[id as AnimeDetailTab]
