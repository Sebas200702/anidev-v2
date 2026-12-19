/**
 * Server-side catalog glyphs of the quick-search modal and the search page.
 *
 * @module domains/search/utils/search-tab-icons/constants
 * @remarks
 * Imported only by the `.astro` markup, never by the client script, so the
 * icon components stay out of the browser bundle.
 */
import {
  IconBook,
  IconBuilding,
  IconDeviceTv,
  IconId,
  IconLayoutGrid,
  IconMicrophone2,
  IconMusic,
  IconNews,
  IconUser,
} from '@tabler/icons-react'
import type { TablerIcon } from '@tabler/icons-react'
import type { QuickSearchScope } from '@search/utils/search-rows'

/** Tab glyph per scope. */
export const QUICK_SEARCH_TAB_ICONS: Record<QuickSearchScope, TablerIcon> = {
  all: IconLayoutGrid,
  anime: IconDeviceTv,
  manga: IconBook,
  music: IconMusic,
  characters: IconUser,
  artists: IconMicrophone2,
  staff: IconId,
  studios: IconBuilding,
  magazines: IconNews,
}
