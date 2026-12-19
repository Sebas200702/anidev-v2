/**
 * Pages of the manga reader.
 *
 * @module domains/settings/catalog/pages/manga
 */
import {
  BRIGHTNESS_RANGE,
  DEFAULT_VISUAL as VISUAL,
  NIGHT_RANGE,
} from '@player/utils/manga-visual'
import {
  IconArrowLeft,
  IconArrowRight,
  IconArrowsHorizontal,
  IconArrowsLeftRight,
  IconArrowsVertical,
  IconAspectRatio,
  IconBackground,
  IconBook,
  IconBook2,
  IconBrightness,
  IconCoffee,
  IconCrop,
  IconFile,
  IconFlame,
  IconMoon,
  IconPageBreak,
  IconSun,
} from '@tabler/icons-react'
import {
  option,
  range,
  segments,
  select,
  toggle,
} from '@settings/catalog/build'
import type { Setting, SettingsPage } from '@settings/catalog/types'

/** The layout is stored whole, so each half brings the other. */
const READING = { mode: 'single', direction: 'rtl' }
const trim = (cropStrength: string) => ({ cropMargins: true, cropStrength })

const LAYOUT: Setting[] = [
  {
    path: 'reader.reading',
    label: 'Show',
    icon: IconBook2,
    control: segments(
      option({ mode: 'single' }, 'One', IconFile),
      option({ mode: 'double' }, 'Two', IconBook),
      option({ mode: 'vertical' }, 'Scroll', IconArrowsVertical),
      option({ mode: 'horizontal' }, 'Strip', IconArrowsHorizontal)
    ),
    fallback: READING,
  },
  {
    path: 'reader.reading',
    label: 'Direction',
    icon: IconArrowsLeftRight,
    control: segments(
      option({ direction: 'rtl' }, 'Right to left', IconArrowLeft),
      option({ direction: 'ltr' }, 'Left to right', IconArrowRight)
    ),
    fallback: READING,
    needs: { path: 'reader.reading', off: { mode: 'vertical' } },
  },
  {
    path: 'reader.fit',
    label: 'Fit to',
    icon: IconAspectRatio,
    control: segments(
      option('width', 'Width'),
      option('height', 'Height'),
      option('original', 'Original')
    ),
    fallback: 'height',
  },
  {
    path: 'reader.visual',
    label: 'Trim margins',
    icon: IconCrop,
    control: segments(
      option({ cropMargins: false }, 'Off'),
      option(trim('soft'), 'Little'),
      option(trim('auto'), 'Auto'),
      option(trim('strong'), 'A lot')
    ),
    fallback: { ...VISUAL },
  },
  {
    path: 'reader.animation',
    label: 'Turning a page',
    icon: IconPageBreak,
    control: select(
      option('slide', 'Slide'),
      option('fade', 'Crossfade'),
      option('curl', 'Curl'),
      option('none', 'No effect')
    ),
    fallback: 'slide',
  },
]

const LIGHT: Setting[] = [
  {
    path: 'reader.visual.background',
    label: 'Background',
    icon: IconBackground,
    control: segments(
      option('black', 'Black', IconMoon),
      option('white', 'White', IconSun),
      option('sepia', 'Sepia', IconCoffee)
    ),
    fallback: VISUAL.background,
  },
  {
    path: 'reader.visual.brightness',
    label: 'Brightness',
    icon: IconBrightness,
    control: range(BRIGHTNESS_RANGE, '%', 5),
    fallback: VISUAL.brightness,
  },
  {
    path: 'reader.visual.nightFilter',
    label: 'Night filter',
    hint: 'Warmer, with less blue light.',
    icon: IconMoon,
    control: toggle,
    fallback: VISUAL.nightFilter,
  },
  {
    path: 'reader.visual.nightIntensity',
    label: 'Warmth',
    icon: IconFlame,
    control: range(NIGHT_RANGE, '%', 5),
    fallback: VISUAL.nightIntensity,
    needs: { path: 'reader.visual.nightFilter', off: false },
  },
]

export const pagesPage: SettingsPage = {
  slug: 'pages',
  title: 'Pages',
  description: 'How they sit and how they turn.',
  preview: 'reader',
  blocks: [{ settings: LAYOUT }],
}

export const lightPage: SettingsPage = {
  slug: 'light',
  title: 'Light',
  description: 'Comfort for your eyes.',
  preview: 'reader',
  blocks: [{ settings: LIGHT }],
}
