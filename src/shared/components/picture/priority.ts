/**
 * Which images a page loads first. `Picture` is lazy and low priority by
 * default; the list or hero that knows what the first viewport shows lifts it.
 *
 * @module shared/components/picture/priority
 * @remarks
 * The one largest first-viewport image (the likely LCP) passes
 * `loading="eager" fetchPriority="high"` itself. Never lift an image that is
 * hidden at load or by a breakpoint: an eager image downloads anyway.
 */
import type { PictureProps } from './types'

/** Props that lift a `Picture`; empty keeps the lazy defaults. */
export type PicturePriority = Pick<PictureProps, 'loading' | 'fetchPriority'>

/**
 * Priority of one image of a list whose first `eagerCount` images sit inside
 * the first viewport on every screen size.
 */
export const picturePriority = (
  index: number,
  eagerCount: number
): PicturePriority =>
  index < eagerCount ? { loading: 'eager', fetchPriority: 'auto' } : {}

/**
 * `sizes` of a 1900x400 strip banner in the hero box (224px tall on phones,
 * 340px from `md`): `object-cover` crops its sides, so it is drawn at
 * height x 4.75, wider than the viewport.
 */
export const STRIP_BANNER_SIZES =
  '(min-width: 768px) max(100vw, 1615px), max(100vw, 1064px)'

/** Hero `sizes` by art: `/banner` is a strip, any other backdrop is 16:9. */
export const bannerSizes = (url: string): string =>
  /\/banner(\?|$)/.test(url) ? STRIP_BANNER_SIZES : '100vw'
