/**
 * Constants of the top result card.
 *
 * @module domains/search/components/search-top-result/constants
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
  type TablerIcon,
} from '@tabler/icons-react'

/** Fact label (as `getPreviewFacts` writes it) → icon. */
export const FACT_ICONS: Readonly<Record<string, TablerIcon>> = {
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
