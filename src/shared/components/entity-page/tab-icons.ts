/**
 * Icon per entity-page tab id.
 *
 * @module shared/components/entity-page/tab-icons
 * @remarks
 * Same Tabler glyphs as the anime and manga detail tabs wherever a section
 * exists in both, so one section shows one glyph everywhere.
 */
import {
  IconBooks,
  IconClipboardList,
  IconDeviceTv,
  IconHierarchy,
  IconLayoutList,
  IconList,
  IconMasksTheater,
  IconMicrophone2,
  IconMovie,
  IconMusic,
  IconNotebook,
  IconPhoto,
  IconPlayerPlay,
  IconTimeline,
  IconUsersGroup,
  type TablerIcon,
} from '@tabler/icons-react'

/** Glyph of a tab whose id is not mapped, so no tab renders bare. */
export const ENTITY_TAB_FALLBACK_ICON: TablerIcon = IconLayoutList

/** Glyph per tab id used by the entity pages. */
export const ENTITY_TAB_ICONS: Readonly<Record<string, TablerIcon>> = {
  overview: IconNotebook,
  appearances: IconDeviceTv,
  voices: IconMicrophone2,
  credits: IconClipboardList,
  roles: IconMasksTheater,
  series: IconBooks,
  anime: IconDeviceTv,
  songs: IconMusic,
  music: IconMusic,
  chapters: IconList,
  media: IconPhoto,
  characters: IconUsersGroup,
  staff: IconMovie,
  related: IconHierarchy,
  episodes: IconPlayerPlay,
  timeline: IconTimeline,
}

/**
 * Glyph for an entity-page tab.
 *
 * @param id - Tab id (`overview`, `voices`…)
 * @returns The mapped glyph, or the generic one for an unknown id
 */
export const getEntityTabIcon = (id: string): TablerIcon =>
  ENTITY_TAB_ICONS[id] ?? ENTITY_TAB_FALLBACK_ICON
