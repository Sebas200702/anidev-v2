/**
 * Constants of the home trending dossier.
 *
 * @module domains/search/components/home-dossier/constants
 */
import type { TrendingKind } from '@search/mappers/home-trending'
import type { SearchType } from '@search/utils/search-url'
import {
  IconAward,
  IconBook,
  IconBooks,
  IconBrush,
  IconBuilding,
  IconCalendar,
  IconCalendarEvent,
  IconChartBar,
  IconClock,
  IconDeviceTv,
  IconDisc,
  IconFlame,
  IconHeadphones,
  IconHeartFilled,
  IconMask,
  IconMicrophone,
  IconMicrophone2,
  IconMovie,
  IconMusic,
  IconNews,
  IconPencil,
  IconStack2,
  IconStarFilled,
  IconTrophy,
  IconUsers,
  IconUserStar,
  type TablerIcon,
} from '@tabler/icons-react'

/** Heading copy of the block. */
export const DOSSIER_HEADING = { title: 'Trending now', kanji: '人気' } as const

/** Label and glyph of each catalog. */
export const DOSSIER_KINDS: Readonly<
  Record<TrendingKind, { label: string; icon: TablerIcon }>
> = {
  anime: { label: 'Anime', icon: IconDeviceTv },
  manga: { label: 'Manga', icon: IconBook },
  character: { label: 'Character', icon: IconUserStar },
  music: { label: 'Music', icon: IconMusic },
  artist: { label: 'Artist', icon: IconMicrophone2 },
  studio: { label: 'Studio', icon: IconBuilding },
  magazine: { label: 'Magazine', icon: IconNews },
  staff: { label: 'Staff', icon: IconBrush },
}

/** Search listing a catalog's most popular entries ("Top …" action). */
export const DOSSIER_TOP_SEARCH: Readonly<
  Record<TrendingKind, { type: SearchType; sort: string }>
> = {
  anime: { type: 'anime', sort: 'popularity' },
  manga: { type: 'manga', sort: 'popularity' },
  character: { type: 'characters', sort: 'favorites' },
  music: { type: 'music', sort: 'popularity' },
  artist: { type: 'artists', sort: 'songs' },
  studio: { type: 'studios', sort: 'titles' },
  magazine: { type: 'magazines', sort: 'titles' },
  staff: { type: 'staff', sort: 'favorites' },
}

/** Glyph per spec field / metric label; unknown keys use {@link DOSSIER_FALLBACK_ICON}. */
export const DOSSIER_FIELD_ICONS: Readonly<Record<string, TablerIcon>> = {
  Type: IconDeviceTv,
  Episodes: IconMovie,
  Season: IconCalendar,
  Studio: IconBuilding,
  Source: IconBook,
  Score: IconStarFilled,
  Status: IconFlame,
  Members: IconUsers,
  Author: IconPencil,
  Serialized: IconNews,
  Since: IconCalendarEvent,
  Chapters: IconBooks,
  Volumes: IconBooks,
  Series: IconMovie,
  Role: IconMask,
  'Voice (JP)': IconMicrophone,
  'Voice (EN)': IconMicrophone,
  'Appears in': IconStack2,
  Favorites: IconHeartFilled,
  Artist: IconMicrophone2,
  Kind: IconDisc,
  Anime: IconDeviceTv,
  Year: IconCalendar,
  'Top song': IconMusic,
  From: IconDeviceTv,
  Songs: IconHeadphones,
  'Theme songs': IconHeadphones,
  Founded: IconCalendarEvent,
  Flagship: IconAward,
  Titles: IconStack2,
  'In top 300': IconTrophy,
  'Series in top 300': IconTrophy,
  Frequency: IconClock,
  Roles: IconBrush,
  Credits: IconChartBar,
  'Top-300 credits': IconChartBar,
  'Best known': IconAward,
}

/** Glyph of a field without its own. */
export { IconHash as DOSSIER_FALLBACK_ICON } from '@tabler/icons-react'

/** Spec rows shown per entry. */
export const DOSSIER_MAX_FIELDS = 8

/** Selector of the dossier root (scopes its tabs and panels). */
export const DOSSIER_SELECTOR = '[data-dossier]'

/** Selector of a switcher tab. */
export const DOSSIER_TAB_SELECTOR = '[data-dossier-tab]'

/** Selector of an entry panel. */
export const DOSSIER_PANEL_SELECTOR = '[data-dossier-panel]'

/** Keys that move the selection, and by how much. */
export const DOSSIER_KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowUp: -1,
  ArrowLeft: -1,
  ArrowDown: 1,
  ArrowRight: 1,
}
