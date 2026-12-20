/**
 * Lookup tables of the Cast text style (the receiver has no design tokens).
 *
 * @module domains/player/cast/text-style/constants
 */
import type {
  SubtitleColor,
  SubtitleEdgeColor,
  SubtitleFont,
} from '@player/types'
import type { CastTextStyle } from '@player/cast/types'

/** Text colors: the dark-theme values of the tokens the overlay uses. */
export const FOREGROUND_HEX: Record<SubtitleColor, string> = {
  white: '#f6f6f6',
  yellow: '#f4d35e',
  brand: '#a1c2ff',
  green: '#7fb069',
}

/** Edge colors, same source as {@link FOREGROUND_HEX}. */
export const EDGE_HEX: Record<SubtitleEdgeColor, string> = {
  black: '#000000',
  white: '#f6f6f6',
  brand: '#a1c2ff',
}

/** Subtitle box color; only its alpha varies. */
export const BACKGROUND_HEX = '#000000'

/** Generic families: the app fonts are not installed on a TV. */
export const FONT_FAMILY_BY_FONT: Record<
  SubtitleFont,
  CastTextStyle['fontFamily']
> = {
  body: 'sans-serif',
  serif: 'serif',
  mono: 'monospace',
}
