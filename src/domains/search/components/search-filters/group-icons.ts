/**
 * Icon beside each filter group's label, keyed by the group name.
 *
 * @module domains/search/components/search-filters/group-icons
 */
import {
  IconBuilding,
  IconCalendar,
  IconCategory,
  IconHash,
  IconHeadphones,
  IconHourglass,
  IconId,
  IconLanguage,
  IconMasksTheater,
  IconNews,
  IconProgress,
  IconStar,
  IconTags,
  IconUsers,
  type TablerIcon,
} from '@tabler/icons-react'

/** Group name → icon; every group `buildFilterGroups` can return. */
export const FILTER_GROUP_ICONS: Readonly<Record<string, TablerIcon>> = {
  producer: IconBuilding,
  magazine: IconNews,
  format: IconCategory,
  status: IconProgress,
  score: IconStar,
  genre: IconTags,
  demo: IconUsers,
  season: IconCalendar,
  year: IconCalendar,
  from: IconCalendar,
  listen: IconHeadphones,
  min: IconHash,
  role: IconMasksTheater,
  lang: IconLanguage,
  kind: IconId,
  decade: IconHourglass,
}
