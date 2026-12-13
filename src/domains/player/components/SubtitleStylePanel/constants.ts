/**
 * Copy and token classes of the subtitle style panel.
 *
 * @module domains/player/components/SubtitleStylePanel/constants
 */
import type {
  SubtitleColor,
  SubtitleFont,
  SubtitleOutline,
} from '@player/types'

export const FONT_LABEL: Record<SubtitleFont, string> = {
  body: 'Nunito Sans',
  serif: 'Serif',
  mono: 'Mono',
}

export const OUTLINE_LABEL: Record<SubtitleOutline, string> = {
  none: 'None',
  thin: 'Thin',
  thick: 'Thick',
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
