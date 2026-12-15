/**
 * Constants of the shared entity-page layout.
 *
 * @module shared/components/entity-page/constants
 */
import {
  IconBadgeHd,
  IconBook,
  IconBooks,
  IconBuilding,
  IconCake,
  IconCalendarEvent,
  IconChartBar,
  IconDeviceTv,
  IconDroplet,
  IconEye,
  IconGenderBigender,
  IconHeart,
  IconId,
  IconInfoCircle,
  IconListNumbers,
  IconMapPin,
  IconMicrophone2,
  IconMusic,
  IconPalette,
  IconProgress,
  IconRuler2,
  IconStack2,
  IconTag,
  IconTools,
  IconUser,
  IconUsers,
  IconVersions,
  IconWeight,
  type TablerIcon,
} from '@tabler/icons-react'
import { mediaWidthsUpTo } from '@utils/media-variant'
import type { EntityImageShape } from './types'

const FRAME =
  'shrink-0 border-2 border-border-strong bg-surface-raised shadow-hard'

/** Picture crop, intrinsics and classes of each hero image shape. */
export const ENTITY_IMAGE_SHAPES: Record<
  EntityImageShape,
  { ratio: string; width: number; height: number; fit?: string; styles: string }
> = {
  poster: {
    ratio: '2 / 3',
    width: 210,
    height: 315,
    styles: `w-36 rounded-lg ${FRAME} md:w-[210px]`,
  },
  portrait: {
    ratio: '3 / 4',
    width: 210,
    height: 280,
    fit: 'portrait-crop-tall',
    styles: `w-36 rounded-lg ${FRAME} md:w-[210px]`,
  },
  square: {
    ratio: '1 / 1',
    width: 240,
    height: 240,
    styles: `w-36 rounded-lg ${FRAME} md:w-60`,
  },
  round: {
    ratio: '1 / 1',
    width: 210,
    height: 210,
    fit: 'portrait-crop',
    styles: `w-36 rounded-full ${FRAME} md:w-[210px]`,
  },
  logo: {
    ratio: '1 / 1',
    width: 210,
    height: 210,
    fit: 'object-contain object-center p-4',
    styles: `w-36 rounded-lg ${FRAME} md:w-[210px]`,
  },
}

/** Slot of the banner: full viewport width. */
export const ENTITY_BANNER_SIZES = '100vw'

/** Banner candidates; blurred cover art needs no more than 1280 px. */
export const ENTITY_BANNER_WIDTHS = mediaWidthsUpTo(1920)
export const ENTITY_BANNER_ART_WIDTHS = mediaWidthsUpTo(1280)

/** Slot of the hero image (`w-36` below `md`, 210 px from `md`). */
export const ENTITY_IMAGE_SIZES = '(min-width: 768px) 210px, 144px'

/** Hero image candidates: 210 px slot at up to 3x density. */
export const ENTITY_IMAGE_WIDTHS = [240, 320, 480, 640] as const

/** Glyph of an information row without a known label. */
export const ENTITY_INFO_FALLBACK_ICON: TablerIcon = IconInfoCircle

/**
 * Glyph per information row, keyed by a lowercase word of the row label. The
 * first key found in the label wins, so `Voice roles` matches `voice` before
 * `role`; keep the more specific words first.
 */
export const ENTITY_INFO_ICONS: ReadonlyArray<readonly [string, TablerIcon]> = [
  ['artist', IconMicrophone2],
  ['version', IconVersions],
  ['qualit', IconBadgeHd],
  ['episodes', IconListNumbers],
  ['also known', IconId],
  ['birth name', IconId],
  ['born', IconCake],
  ['birthday', IconCake],
  ['birthplace', IconMapPin],
  ['hometown', IconMapPin],
  ['blood', IconDroplet],
  ['height', IconRuler2],
  ['weight', IconWeight],
  ['hobbies', IconPalette],
  ['skills', IconTools],
  ['gender', IconGenderBigender],
  ['eyes', IconEye],
  ['hair', IconUser],
  ['voice', IconMicrophone2],
  ['role', IconUser],
  ['credits', IconBooks],
  ['position', IconTag],
  ['themes', IconMusic],
  ['songs', IconMusic],
  ['music', IconMusic],
  ['anime', IconDeviceTv],
  ['manga', IconBook],
  ['serialization', IconBuilding],
  ['studio', IconBuilding],
  ['established', IconCalendarEvent],
  ['published', IconCalendarEvent],
  ['active', IconCalendarEvent],
  ['status', IconProgress],
  ['publishing', IconProgress],
  ['finished', IconProgress],
  ['hiatus', IconProgress],
  ['discontinued', IconProgress],
  ['series', IconStack2],
  ['members', IconUsers],
  ['favorites', IconHeart],
  ['score', IconChartBar],
  ['demographic', IconUsers],
  ['source', IconBook],
  ['type', IconDeviceTv],
]
