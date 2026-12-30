/**
 * Icon per manga detail tab.
 *
 * @module domains/manga/components/manga-page/tab-icons
 * @remarks
 * Same Tabler set and glyphs as the anime detail tabs where a tab exists in
 * both (overview, media, characters, related).
 */
import type { EntityTab } from '@components/entity-page'
import {
  IconHierarchy,
  IconList,
  IconNotebook,
  IconPencil,
  IconPhoto,
  IconTimeline,
  IconUsersGroup,
  type TablerIcon,
} from '@tabler/icons-react'

/** Glyph shown before each manga tab label. */
export const MANGA_TAB_ICONS: Record<string, TablerIcon> = {
  overview: IconNotebook,
  'reading-order': IconTimeline,
  chapters: IconList,
  media: IconPhoto,
  characters: IconUsersGroup,
  staff: IconPencil,
  related: IconHierarchy,
}

/** The tabs with their icon and their label in the page language. */
export const toTabCopy = (
  tabs: readonly EntityTab[],
  t: (label: string) => string
) =>
  tabs.map((tab) => ({
    ...tab,
    label: t(tab.label),
    Icon: MANGA_TAB_ICONS[tab.id],
  }))
