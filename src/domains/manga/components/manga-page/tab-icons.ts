/**
 * Icon per manga detail tab.
 *
 * @module domains/manga/components/manga-page/tab-icons
 * @remarks
 * Same Tabler set and glyphs as the anime detail tabs where a tab exists in
 * both (overview, media, characters, related).
 */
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
