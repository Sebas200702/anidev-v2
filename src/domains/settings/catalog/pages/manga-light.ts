/**
 * The light page of the manga reader settings.
 *
 * @module domains/settings/catalog/pages/manga-light
 */
import {
  BRIGHTNESS_RANGE,
  DEFAULT_VISUAL as VISUAL,
  NIGHT_RANGE,
} from '@player/utils/manga-visual'
import {
  IconBackground,
  IconBrightness,
  IconCoffee,
  IconFlame,
  IconMoon,
  IconSun,
} from '@tabler/icons-react'
import { option, range, segments, toggle } from '@settings/catalog/build'
import type { Setting, SettingsPage } from '@settings/catalog/types'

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

export const lightPage: SettingsPage = {
  slug: 'light',
  title: 'Light::lamp',
  description: 'Comfort for your eyes.',
  preview: 'reader',
  blocks: [{ settings: LIGHT }],
}
