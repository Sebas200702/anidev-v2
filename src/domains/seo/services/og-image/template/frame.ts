/**
 * Art frame of the card: the entity's art, large, with a hard offset shadow.
 *
 * @module domains/seo/services/og-image/template/frame
 * @remarks `border-2 border-border-strong rounded-lg` with the editorial
 * accent shadow pushed far out, so the art reads as a printed poster.
 * Without art the frame holds the media placeholder plate; logos sit
 * contained on the raised surface; the branded default holds the lockup.
 */
import {
  OG_COLORS,
  OG_LAYOUT,
  OG_LOGO_DATA_URI,
  OG_LOGO_RATIO,
  OG_RADIUS,
  OG_SIZE,
} from '@seo/constants/og-image'
import type { OgCard } from '@seo/services/og-image/types'
import { OG_FRAME_BORDER, OG_FRAME_SIZE } from './frame-size'
import { abs, box, img, type OgElement } from './h'
import { plateUri } from './plates'
import { mono } from './text'

/** Logo inset inside its plate. */
const LOGO_INSET = 40

/** The AniDev mark over its wordmark (branded default). */
const lockup = (width: number): OgElement => {
  const markWidth = Math.round(width * 0.56)
  return box(
    { flexDirection: 'column', alignItems: 'center', gap: 24 },
    img(OG_LOGO_DATA_URI, markWidth, Math.round(markWidth / OG_LOGO_RATIO)),
    box(mono(64, OG_COLORS.text, -0.02, { lineHeight: 1 }), 'AniDev')
  )
}

const content = (card: OgCard, width: number, height: number): OgElement => {
  if (card.shape === 'brand') return lockup(width)
  if (card.shape.startsWith('logo') && card.poster) {
    return img(card.poster, width - LOGO_INSET, height - LOGO_INSET, {
      objectFit: 'contain',
    })
  }
  return img(card.poster ?? plateUri(card.section), width, height, {
    objectFit: 'cover',
  })
}

/** Top of the frame: centred, nudged up so the shadow stays balanced. */
export const frameTop = (card: OgCard): number =>
  Math.round(
    (OG_SIZE.height - OG_FRAME_SIZE[card.shape].height - OG_LAYOUT.artShadow) /
      2
  )

/** The framed art, absolutely positioned on the left. */
export const frame = (card: OgCard): OgElement => {
  const { width, height } = OG_FRAME_SIZE[card.shape]
  const inner = {
    width: width - OG_FRAME_BORDER * 2,
    height: height - OG_FRAME_BORDER * 2,
  }
  // Satori sizes boxes without their border: the content box is the inner
  // size, so the frame keeps its outer size.
  return abs(
    {
      left: OG_LAYOUT.gutter,
      top: frameTop(card),
      width: inner.width,
      height: inner.height,
      alignItems: 'center',
      justifyContent: 'center',
      border: `${OG_FRAME_BORDER}px solid ${OG_COLORS.borderStrong}`,
      borderRadius: OG_RADIUS.lg,
      backgroundColor:
        card.shape === 'logo-art'
          ? OG_COLORS.logoPlate
          : OG_COLORS.surfaceRaised,
      boxShadow: `${OG_LAYOUT.artShadow}px ${OG_LAYOUT.artShadow}px 0 0 ${OG_COLORS.accent}`,
      overflow: 'hidden',
    },
    content(card, inner.width, inner.height)
  )
}
