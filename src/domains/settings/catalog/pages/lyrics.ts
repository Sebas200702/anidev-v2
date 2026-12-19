/**
 * Page of the lyrics.
 *
 * @module domains/settings/catalog/pages/lyrics
 */
import { DEFAULT_LAYERS } from '@player/services/lyrics/constants'
import {
  DEFAULT_LYRICS_STYLE as STYLE,
  LYRICS_SIZE_RANGE as SIZE,
} from '@player/services/lyrics/style'
import {
  IconBackground,
  IconBold,
  IconColorSwatch,
  IconHighlight,
  IconLanguage,
  IconLanguageHiragana,
  IconLetterCase,
  IconMicrophone2,
  IconTextSize,
  IconTypography,
} from '@tabler/icons-react'
import {
  list,
  option,
  range,
  segments,
  swatch,
  swatches,
  toggle,
} from '@settings/catalog/build'
import type { Setting, SettingsPage } from '@settings/catalog/types'

const COLORS = swatches(
  swatch('white', 'White', '--color-neutral-50'),
  swatch('gray', 'Gray', '--color-neutral-400'),
  swatch('yellow', 'Yellow', '--color-warning'),
  swatch('brand', 'Accent', '--color-brand-300'),
  swatch('green', 'Green', '--color-success')
)
const needsLyrics = { path: 'lyrics.isVisible', off: false }

const CONTENT: Setting[] = [
  {
    path: 'lyrics.isVisible',
    label: 'Show lyrics',
    icon: IconMicrophone2,
    control: toggle,
    fallback: true,
  },
  {
    path: 'lyrics.layers',
    label: 'In',
    hint: 'Each one shows when the song has it.',
    icon: IconLanguage,
    control: list(
      option('original', 'Original', IconLanguageHiragana),
      option('romaji', 'Romaji', IconLetterCase),
      option('es', 'Spanish', IconLanguage),
      option('en', 'English', IconLanguage)
    ),
    fallback: [...DEFAULT_LAYERS],
    needs: needsLyrics,
  },
  {
    path: 'lyrics.sync',
    label: 'Highlight by',
    icon: IconHighlight,
    control: segments(option('line', 'Line'), option('auto', 'Word')),
    fallback: 'line',
    needs: needsLyrics,
  },
]

const LOOK: Setting[] = [
  {
    path: 'lyrics.style.font',
    label: 'Font',
    icon: IconTypography,
    control: segments(
      option('default', 'Nunito Sans'),
      option('serif', 'Serif'),
      option('mono', 'Mono')
    ),
    fallback: STYLE.font,
  },
  {
    path: 'lyrics.style.size',
    label: 'Size',
    icon: IconTextSize,
    control: range({ min: SIZE.min * 100, max: SIZE.max * 100 }, '%', 10, 100),
    fallback: STYLE.size,
  },
  {
    path: 'lyrics.style.weight',
    label: 'Weight',
    icon: IconBold,
    control: segments(
      option(400, 'Normal'),
      option(600, 'Bold'),
      option(800, 'Heavy')
    ),
    fallback: STYLE.weight,
  },
  {
    path: 'lyrics.style.activeColor',
    label: 'Current line',
    icon: IconColorSwatch,
    control: COLORS,
    fallback: STYLE.activeColor,
  },
  {
    path: 'lyrics.style.inactiveColor',
    label: 'Other lines',
    icon: IconColorSwatch,
    control: COLORS,
    fallback: STYLE.inactiveColor,
  },
  {
    path: 'lyrics.style.background',
    label: 'Karaoke background',
    icon: IconBackground,
    control: segments(
      option('off', 'Off'),
      option('subtle', 'Subtle'),
      option('vivid', 'Vivid')
    ),
    fallback: STYLE.background,
  },
]

export const lyricsPage: SettingsPage = {
  slug: 'lyrics',
  title: 'Lyrics',
  description: 'What you read while it plays.',
  preview: 'lyrics',
  blocks: [{ settings: CONTENT }, { title: 'Look', settings: LOOK }],
}
