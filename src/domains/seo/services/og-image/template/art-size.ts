/**
 * Panel size per art shape.
 *
 * @module domains/seo/services/og-image/template/art-size
 */
import type { OgShape } from '../types'

/** Panel size per shape, in px. */
export const OG_ART_SIZE: Record<OgShape, { width: number; height: number }> = {
  portrait: { width: 330, height: 470 },
  square: { width: 400, height: 400 },
  logo: { width: 420, height: 290 },
  brand: { width: 360, height: 360 },
}
