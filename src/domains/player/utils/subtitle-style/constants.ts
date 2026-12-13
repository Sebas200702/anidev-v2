/**
 * Lookup tables of the subtitle style (design tokens, no raw colours).
 *
 * @module domains/player/utils/subtitle-style/constants
 */
import type {
  SubtitleColor,
  SubtitleEdge,
  SubtitleEdgeColor,
  SubtitleFont,
  SubtitleOutline,
} from '@player/types'

export const SUBTITLE_FONTS: readonly SubtitleFont[] = ['body', 'serif', 'mono']
export const SUBTITLE_COLORS: readonly SubtitleColor[] = [
  'white',
  'yellow',
  'brand',
  'green',
]
export const SUBTITLE_OUTLINES: readonly SubtitleOutline[] = [
  'none',
  'thin',
  'medium',
  'thick',
]
export const SUBTITLE_EDGES: readonly SubtitleEdge[] = ['outline', 'shadow']
export const SUBTITLE_EDGE_COLORS: readonly SubtitleEdgeColor[] = [
  'black',
  'white',
  'brand',
]

/** Font stacks; the body and label fonts are design tokens. */
export const FONT_FAMILY: Record<SubtitleFont, string> = {
  body: 'var(--font-body)',
  serif: 'ui-serif, Georgia, serif',
  mono: 'var(--font-label)',
}

/** Text colours as design-token variables. */
export const COLOR_VALUE: Record<SubtitleColor, string> = {
  white: 'var(--color-neutral-50)',
  yellow: 'var(--color-warning)',
  brand: 'var(--color-brand-300)',
  green: 'var(--color-success)',
}

/**
 * Visible edge width in em (scales with the font size and the fullscreen
 * container); `none` draws no edge.
 */
export const OUTLINE_EM: Record<SubtitleOutline, number> = {
  none: 0,
  thin: 0.04,
  medium: 0.07,
  thick: 0.1,
}

/** Edge colours: black is the legacy outline, the rest are design tokens. */
export const EDGE_COLOR_VALUE: Record<SubtitleEdgeColor, string> = {
  black: 'rgb(0 0 0)',
  white: 'var(--color-neutral-50)',
  brand: 'var(--color-brand-300)',
}

/** Font size of a 100 % subtitle, in container-width percent. */
export const BASE_SIZE_CQW = 2.2

/** Smallest font size a subtitle may reach, in px (mini-player legibility). */
export const MIN_FONT_PX = 11

/** Bottom offset range the position slider maps to, in percent of height. */
export const MIN_BOTTOM_PERCENT = 4
export const MAX_BOTTOM_PERCENT = 40

export const SIZE_RANGE = { min: 50, max: 200 } as const
