/**
 * Icon per manga detail tab.
 *
 * @module domains/manga/components/manga-page/tab-icons
 * @remarks
 * Same Tabler set and glyphs as the anime detail tabs where a tab exists in
 * both (overview, characters, related).
 */
import {
  IconHierarchy,
  IconList,
  IconNotebook,
  IconPencil,
  IconUsersGroup,
  type TablerIcon,
} from '@tabler/icons-react'

/** Glyph shown before each manga tab label. */
export const MANGA_TAB_ICONS: Record<string, TablerIcon> = {
  overview: IconNotebook,
  chapters: IconList,
  characters: IconUsersGroup,
  staff: IconPencil,
  related: IconHierarchy,
}
