/**
 * Hero image frame, as `EntityHero` draws it.
 *
 * @module domains/seo/services/og-image/template/frame
 * @remarks `ENTITY_IMAGE_SHAPES`: `border-2 border-border-strong
 * bg-surface-raised shadow-hard`, `rounded-lg` (or `rounded-full` for
 * people). Without an image the frame holds the media placeholder plate;
 * the branded default holds the AniDev mark on the plate.
 */
import {
  OG_COLORS,
  OG_LOGO_DATA_URI,
  OG_LOGO_RATIO,
  OG_RADIUS,
  OG_SHADOW,
} from '@seo/constants/og-image'
import type { OgCard } from '../types'
import { OG_FRAME_SIZE } from './frame-size'
import { box, img, type OgElement } from './h'
import { plateUri } from './plates'

const BORDER = 2

const content = (card: OgCard, width: number, height: number): OgElement => {
  if (card.shape === 'brand') {
    const markWidth = Math.round(width * 0.62)
    return img(
      OG_LOGO_DATA_URI,
      markWidth,
      Math.round(markWidth / OG_LOGO_RATIO)
    )
  }
  return img(card.poster ?? plateUri(card.section), width, height, {
    objectFit: 'cover',
    borderRadius: card.shape === 'round' ? 999 : 0,
  })
}

/** The framed hero image. */
export const frame = (card: OgCard): OgElement => {
  const { width, height } = OG_FRAME_SIZE[card.shape]
  const inner = { width: width - BORDER * 2, height: height - BORDER * 2 }
  const contained = card.shape === 'logo' && card.poster !== null
  // Satori sizes boxes without their border: the content box is the inner
  // size, so the frame keeps its outer size.
  return box(
    {
      width: inner.width,
      height: inner.height,
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      border: `${BORDER}px solid ${OG_COLORS.borderStrong}`,
      borderRadius: card.shape === 'round' ? 999 : OG_RADIUS.lg,
      backgroundColor: OG_COLORS.surfaceRaised,
      boxShadow: OG_SHADOW.hard,
      overflow: 'hidden',
    },
    contained
      ? img(card.poster as string, inner.width - 40, inner.height - 40, {
          objectFit: 'contain',
        })
      : content(card, inner.width, inner.height)
  )
}
