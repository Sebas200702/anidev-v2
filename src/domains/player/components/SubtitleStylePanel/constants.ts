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
  body: 'Normal',
  serif: 'Serif',
  mono: 'Mono',
}

export const OUTLINE_LABEL: Record<SubtitleOutline, string> = {
  none: 'Ninguno',
  thin: 'Fino',
  thick: 'Grueso',
}

/** Swatch fill (design-token utility) and accessible name per colour. */
export const COLOR_SWATCH: Record<
  SubtitleColor,
  { label: string; className: string }
> = {
  white: { label: 'Blanco', className: 'bg-neutral-50' },
  yellow: { label: 'Amarillo', className: 'bg-warning' },
  brand: { label: 'Color de marca', className: 'bg-brand-300' },
  green: { label: 'Verde', className: 'bg-success' },
}
