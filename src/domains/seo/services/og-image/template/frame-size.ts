/**
 * Size of the art frame per shape.
 *
 * @module domains/seo/services/og-image/template/frame-size
 * @remarks The art dominates the card: covers are 2:3, portraits and
 * people photos 3:4, songs, logos and the brand lockup square. Sizes are
 * outer (border included); the text column takes the rest of the width.
 */
import type { OgShape } from '@seo/services/og-image/types'

/** Border of the art frame (`border-2` at the card's scale). */
export const OG_FRAME_BORDER = 3

/** Frame size per shape, in px (border included). */
export const OG_FRAME_SIZE: Record<OgShape, { width: number; height: number }> =
  {
    poster: { width: 340, height: 510 },
    portrait: { width: 360, height: 480 },
    round: { width: 360, height: 480 },
    square: { width: 440, height: 440 },
    logo: { width: 420, height: 420 },
    'logo-art': { width: 420, height: 420 },
    brand: { width: 420, height: 420 },
  }

/** Diameter of a cast / staff avatar. */
export const OG_AVATAR_SIZE = 84
