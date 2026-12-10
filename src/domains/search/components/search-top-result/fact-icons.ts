/**
 * Icon beside each fact of the top result (`Season`, `Episodes`, …).
 *
 * @module domains/search/components/search-top-result/fact-icons
 */
import {
  IconBook,
  IconBroadcast,
  IconBuilding,
  IconCake,
  IconCalendar,
  IconCalendarEvent,
  IconCategory,
  IconClock,
  IconDeviceTv,
  IconFlag,
  IconId,
  IconLanguage,
  IconMasksTheater,
  IconMicrophone,
  IconMusic,
  IconPencil,
  IconPlayerPlay,
  type Icon,
} from '@tabler/icons-react'

/** Fact label (as `getPreviewFacts` writes it) → icon. */
const FACT_ICONS: Readonly<Record<string, Icon>> = {
  Aired: IconCalendarEvent,
  Anime: IconDeviceTv,
  Authors: IconPencil,
  Birthday: IconCake,
  Endings: IconMusic,
  English: IconLanguage,
  Episodes: IconPlayerPlay,
  Established: IconFlag,
  Format: IconCategory,
  Japanese: IconLanguage,
  Language: IconLanguage,
  Length: IconClock,
  Manga: IconBook,
  Openings: IconMusic,
  Published: IconCalendarEvent,
  'Publishing now': IconBroadcast,
  Role: IconMasksTheater,
  Season: IconCalendar,
  Songs: IconMusic,
  'Staff credits': IconId,
  Studio: IconBuilding,
  Titles: IconBook,
  Type: IconCategory,
  'Voice roles': IconMicrophone,
}

/** The icon of a fact label, if it has one. */
export const getFactIcon = (label: string): Icon | undefined =>
  FACT_ICONS[label]
