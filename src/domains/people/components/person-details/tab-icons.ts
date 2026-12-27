/**
 * Icon per person-page tab.
 *
 * @module domains/people/components/person-details/tab-icons
 */
import { ENTITY_TAB_ICONS } from '@components/entity-page/tab-icons'
import {
  IconFileText,
  IconLayoutGrid,
  IconMasksTheater,
  type TablerIcon,
} from '@tabler/icons-react'

/** Glyph shown before each person tab label. */
export const PERSON_TAB_ICONS: Record<string, TablerIcon> = {
  overview: IconLayoutGrid,
  credits: IconFileText,
  roles: IconMasksTheater,
  media: ENTITY_TAB_ICONS.media as TablerIcon,
}
