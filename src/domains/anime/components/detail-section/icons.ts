/**
 * Icon per detail-page section, shared by section headings and tabs.
 *
 * @module domains/anime/components/detail-section/icons
 * @remarks
 * Section ids match the tab ids, so one map keeps a tab and its heading on
 * the same glyph.
 */
import type { AnimeDetailTab } from '@anime/utils/anime-detail-tab'
import {
  IconHierarchy,
  IconMovie,
  IconMusic,
  IconNotebook,
  IconPhoto,
  IconUsersGroup,
  type TablerIcon,
} from '@tabler/icons-react'

/** Glyph shown next to each section heading and tab label. */
export const DETAIL_SECTION_ICONS: Record<AnimeDetailTab, TablerIcon> = {
  overview: IconNotebook,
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
