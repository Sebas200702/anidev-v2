/**
 * Copy and token classes of the subtitle style panel.
 *
 * @module domains/player/components/SubtitleStylePanel/constants
 */
import type {
  SubtitleColor,
  SubtitleEdge,
  SubtitleEdgeColor,
  SubtitleFont,
  SubtitleOutline,
} from '@player/types'

export const FONT_LABEL: Record<SubtitleFont, string> = {
  body: 'Nunito Sans',
  serif: 'Serif',
  mono: 'Mono',
}

/** Edge width tiers; `none` is the «None» edge mode, not a width. */
export const EDGE_WIDTHS = ['thin', 'medium', 'thick'] as const

export const OUTLINE_LABEL: Record<SubtitleOutline, string> = {
  none: 'None',
  thin: 'Thin',
  medium: 'Medium',
  thick: 'Thick',
}

/** Edge control value: no edge, or one of the two edge styles. */
export type EdgeMode = 'none' | SubtitleEdge

export const EDGE_MODES: readonly EdgeMode[] = ['none', 'outline', 'shadow']

export const EDGE_MODE_LABEL: Record<EdgeMode, string> = {
  none: 'None',
  outline: 'Outline',
  shadow: 'Shadow',
}

/** Swatch fill (design-token utility) and accessible name per edge colour. */
export const EDGE_COLOR_SWATCH: Record<
  SubtitleEdgeColor,
  { label: string; className: string }
> = {
  black: { label: 'Black edge', className: 'bg-neutral-950' },
  white: { label: 'White edge', className: 'bg-neutral-50' },
  brand: { label: 'Brand color edge', className: 'bg-brand-300' },
}

/** Swatch fill (design-token utility) and accessible name per colour. */
export const COLOR_SWATCH: Record<
  SubtitleColor,
  { label: string; className: string }
> = {
  white: { label: 'White', className: 'bg-neutral-50' },
  yellow: { label: 'Yellow', className: 'bg-warning' },
  brand: { label: 'Brand color', className: 'bg-brand-300' },
  green: { label: 'Green', className: 'bg-success' },
}
