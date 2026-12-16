/**
 * Size of the hero image frame per shape.
 *
 * @module domains/seo/services/og-image/template/frame-size
 * @remarks `ENTITY_IMAGE_SHAPES` of the entity page at the card's scale: a
 * 196px-wide frame, 2:3 for posters, 3:4 for portraits, square otherwise.
 */
import { OG_LAYOUT } from '@seo/constants/og-image'
import type { OgShape } from '../types'

const W = OG_LAYOUT.imageWidth

/** Frame size per shape, in px (border included). */
export const OG_FRAME_SIZE: Record<OgShape, { width: number; height: number }> =
  {
    poster: { width: W, height: Math.round((W * 3) / 2) },
    portrait: { width: W, height: Math.round((W * 4) / 3) },
    round: { width: W, height: W },
    square: { width: W, height: W },
    logo: { width: W, height: W },
    brand: { width: W, height: W },
  }

/** Diameter of a cast / staff avatar (`PersonAvatar`, `size-18` x1.25). */
export const OG_AVATAR_SIZE = 90
