/**
 * Copy and token classes of the lyrics style panel.
 *
 * @module domains/player/components/LyricsStage/lyrics-style-constants
 */
import type {
  LyricsBackground,
  LyricsColor,
  LyricsFont,
  LyricsWeight,
} from '@player/services/lyrics'

export const LYRICS_FONT_LABEL: Record<LyricsFont, string> = {
  default: 'Default (Nunito Sans)',
  serif: 'Serif',
  mono: 'Mono',
}

/** Weights as segmented-control keys. */
export const LYRICS_WEIGHT_LABEL: Record<`${LyricsWeight}`, string> = {
  '400': 'Reg',
  '500': 'Med',
  '600': 'Semi',
  '700': 'Bold',
  '800': 'Black::weight',
}

/** Swatch fill (design-token utility) and accessible name per colour. */
export const LYRICS_COLOR_SWATCH: Record<
  LyricsColor,
  { label: string; className: string }
> = {
  white: { label: 'White', className: 'bg-neutral-50' },
  gray: { label: 'Gray', className: 'bg-neutral-400' },
  yellow: { label: 'Yellow', className: 'bg-warning' },
  brand: { label: 'Brand color', className: 'bg-brand-300' },
  green: { label: 'Green', className: 'bg-success' },
}

/** Background intensities as segmented-control labels. */
export const LYRICS_BACKGROUND_LABEL: Record<LyricsBackground, string> = {
  off: 'Off',
  subtle: 'Subtle',
  vivid: 'Vivid',
}
