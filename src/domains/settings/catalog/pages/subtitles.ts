/**
 * Page of the episode subtitles.
 *
 * @module domains/settings/catalog/pages/subtitles
 */
import { DEFAULT_SUBTITLE_STYLE as DEFAULTS } from '@player/constants'
import {
  IconArrowsVertical,
  IconBackground,
  IconColorSwatch,
  IconLineHeight,
  IconTextScan2,
  IconTextSize,
  IconTypography,
} from '@tabler/icons-react'
import {
  option,
  range,
  segments,
  swatch,
  swatches,
} from '@settings/catalog/build'
import type { Setting, SettingsPage } from '@settings/catalog/types'

const PERCENT = { min: 0, max: 100 }
const needsEdge = { path: 'player.subtitles.outline', off: 'none' }

const TEXT: Setting[] = [
  {
    path: 'player.subtitles.font',
    label: 'Font',
    icon: IconTypography,
    control: segments(
      option('body', 'Nunito Sans'),
      option('serif', 'Serif'),
      option('mono', 'Mono')
    ),
    fallback: DEFAULTS.font,
  },
  {
    path: 'player.subtitles.size',
    label: 'Size',
    icon: IconTextSize,
    control: range({ min: 50, max: 200 }, '%', 5),
    fallback: DEFAULTS.size,
  },
  {
    path: 'player.subtitles.color',
    label: 'Color',
    icon: IconColorSwatch,
    control: swatches(
      swatch('white', 'White', '--color-neutral-50'),
      swatch('yellow', 'Yellow', '--color-warning'),
      swatch('brand', 'Accent', '--color-brand-300'),
      swatch('green', 'Green', '--color-success')
    ),
    fallback: DEFAULTS.color,
  },
  {
    path: 'player.subtitles.position',
    label: 'Height',
    icon: IconArrowsVertical,
    control: range(PERCENT, '%', 5),
    fallback: DEFAULTS.position,
  },
]

const AROUND: Setting[] = [
  {
    path: 'player.subtitles.outline',
    label: 'Edge',
    icon: IconLineHeight,
    control: segments(
      option('none', 'None'),
      option('thin', 'Thin'),
      option('medium', 'Medium'),
      option('thick', 'Thick')
    ),
    fallback: DEFAULTS.outline,
  },
  {
    path: 'player.subtitles.edge',
    label: 'Edge style',
    icon: IconTextScan2,
    control: segments(option('outline', 'Outline'), option('shadow', 'Shadow')),
    fallback: DEFAULTS.edge,
    needs: needsEdge,
  },
  {
    path: 'player.subtitles.edgeColor',
    label: 'Edge color',
    icon: IconColorSwatch,
    control: swatches(
      swatch('black', 'Black', '--color-neutral-950'),
      swatch('white', 'White', '--color-neutral-50'),
      swatch('brand', 'Accent', '--color-brand-300')
    ),
    fallback: DEFAULTS.edgeColor,
    needs: needsEdge,
  },
  {
    path: 'player.subtitles.backgroundOpacity',
    label: 'Background',
    icon: IconBackground,
    control: range(PERCENT, '%', 5, 100),
    fallback: DEFAULTS.backgroundOpacity,
  },
]

export const subtitlesPage: SettingsPage = {
  slug: 'subtitles',
  title: 'Subtitles',
  description: 'See every change on the picture.',
  preview: 'subtitles',
  blocks: [
    { title: 'Text', settings: TEXT },
    { title: 'Around the text', settings: AROUND },
  ],
}
