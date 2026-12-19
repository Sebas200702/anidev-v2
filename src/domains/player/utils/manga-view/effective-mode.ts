/**
 * Effective reading mode: what the reader renders given the screen.
 *
 * @module domains/player/utils/manga-view/effective-mode
 */
import type { ReadingMode } from '@player/engines/manga/types'
import type { EffectiveFit, FitMode, Size } from '@player/utils/manga-zoom'

/** Viewport width under which a portrait screen counts as a phone, px. */
export const NARROW_WIDTH_PX = 640

/** Phone-sized portrait viewport: narrow and taller than wide. */
export const isNarrowPortrait = ({ width, height }: Size): boolean =>
  width < NARROW_WIDTH_PX && height > width

/** Double page renders as single when the screen is narrow. */
export const collapseDouble = (
  mode: ReadingMode,
  isNarrow: boolean
): ReadingMode => (mode === 'double' && isNarrow ? 'single' : mode)

/**
 * Mode to render: double page collapses to single on a narrow portrait
 * viewport (the stored preference stays double); other modes are untouched.
 */
export const resolveEffectiveMode = (
  mode: ReadingMode,
  viewport: Size
): ReadingMode => collapseDouble(mode, isNarrowPortrait(viewport))

/**
 * Fit to render: on a narrow portrait screen fit height contains the page
 * (fits the viewport width too) so a wide spread is not cropped; the stored
 * preference and the other fits are untouched.
 */
export const resolveEffectiveFit = (
  fit: FitMode,
  isNarrow: boolean
): EffectiveFit => (fit === 'height' && isNarrow ? 'contain' : fit)
