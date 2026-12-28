/**
 * Constants of the shared entity-page layout.
 *
 * @module shared/components/entity-page/constants
 */
import {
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
  IconWeight,
  type TablerIcon,
} from '@tabler/icons-react'
import { mediaWidthsUpTo } from '@utils/media-variant'
import { ENTITY_CARD_ICONS, ENTITY_FACT_ICONS } from './info-icons'
import type { EntityImageShape } from './types'

/** Plate under logo art: mid gray, so black and white artwork both read. */
export const LOGO_ART_PLATE_CLASS = 'bg-neutral-400'

const BORDER = 'shrink-0 border-2 border-border-strong shadow-hard'
const FRAME = `${BORDER} bg-surface-raised`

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
  logo: {
    ratio: '1 / 1',
    width: 210,
    height: 210,
    fit: 'object-contain object-center p-4',
    styles: `w-36 rounded-lg ${FRAME} md:w-[210px]`,
  },
  'logo-art': {
    ratio: '1 / 1',
    width: 210,
    height: 210,
    fit: 'object-contain object-center p-4',
    styles: `w-36 rounded-lg ${BORDER} ${LOGO_ART_PLATE_CLASS} md:w-[210px]`,
  },
}

/** Card grid of an entity page, four wide; the parent is an `@container`. */
export const ENTITY_CARD_GRID =
  'grid grid-cols-2 gap-x-4 gap-y-6 @md:grid-cols-3 @2xl:grid-cols-4'

/** The grid of a studio or magazine page, five on desktop. */
export const ENTITY_CARD_GRID_WIDE =
  'grid grid-cols-2 gap-x-4 gap-y-6 @md:grid-cols-3 @2xl:grid-cols-5'

/** Row list of an entity page, the list view of a card grid. */
export const ENTITY_ROW_LIST = 'divide-border flex flex-col divide-y'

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
  ...ENTITY_CARD_ICONS,
  ...ENTITY_FACT_ICONS,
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
