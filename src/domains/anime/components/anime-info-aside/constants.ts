/**
 * Glyphs and labels for the detail aside information rows.
 *
 * @module domains/anime/components/anime-info-aside/constants
 */
import {
  IconBook,
  IconBuilding,
  IconCalendar,
  IconDeviceTv,
  IconLeaf,
  IconProgress,
  IconShieldCheck,
  IconStack2,
  type TablerIcon,
} from '@tabler/icons-react'

/** Icon per information row, keyed by the row label from `buildInfoRows`. */
export const INFO_ROW_ICONS: Readonly<Record<string, TablerIcon>> = {
  Type: IconDeviceTv,
  Episodes: IconStack2,
  Status: IconProgress,
  Aired: IconCalendar,
  Season: IconLeaf,
  Studio: IconBuilding,
  Source: IconBook,
  Rating: IconShieldCheck,
}

/** English month abbreviations for the `Aired` range, by UTC month index. */
export const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const
