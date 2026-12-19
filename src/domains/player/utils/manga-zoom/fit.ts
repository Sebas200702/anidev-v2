/**
 * Fit scale of the page inside the reader viewport (no DOM).
 *
 * @module domains/player/utils/manga-zoom/fit
 */
import type { FitMode, Size } from './util'

/** Stored fit modes plus `contain`, which only the reader derives. */
export type EffectiveFit = FitMode | 'contain'

/**
 * Scale that fits `page` in `viewport` per `mode`; 1 for unmeasured pages.
 *
 * @remarks
 * `contain` fits both axes (the smaller of the width and height scales), so
 * the whole page is visible.
 */
export const fitScale = (
  mode: EffectiveFit,
  viewport: Size,
  page: Size
): number => {
  if (mode === 'original' || page.width <= 0 || page.height <= 0) return 1
  const byWidth = viewport.width / page.width
  const byHeight = viewport.height / page.height
  if (mode === 'contain') return Math.min(byWidth, byHeight)
  return mode === 'width' ? byWidth : byHeight
}
