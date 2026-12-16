/**
 * Background layers and the logo lockup.
 *
 * @module domains/seo/services/og-image/template/layers
 */
import {
  OG_COLORS,
  OG_FONT_FAMILY,
  OG_HOST_LABEL,
  OG_LAYOUT,
  OG_LOGO_DATA_URI,
  OG_SIZE,
} from '@seo/constants/og-image'
import type { OgCard } from '../types'
import { getBackdropUri } from './backdrop'
import { abs, box, img, type OgElement } from './h'

const TEXTURE = { left: 560, width: 640 } as const

/** Blurred art texture, slab illustration and a bleeding logo watermark. */
export const backgroundLayers = (card: OgCard): Array<OgElement | null> => [
  card.backdrop
    ? abs(
        { left: TEXTURE.left, top: 0, opacity: 0.6 },
        img(card.backdrop, TEXTURE.width, OG_SIZE.height)
      )
    : null,
  abs({
    left: TEXTURE.left,
    top: 0,
    width: 220,
    height: OG_SIZE.height,
    backgroundImage: `linear-gradient(90deg, ${OG_COLORS.surface}, rgba(18,18,18,0))`,
  }),
  abs(
    { left: 0, top: 0 },
    img(getBackdropUri(), OG_SIZE.width, OG_SIZE.height)
  ),
  abs({ left: -110, top: 230, opacity: 0.07 }, img(OG_LOGO_DATA_URI, 520, 520)),
]

/** Large AniDev lockup: mark, wordmark and host. */
export const lockup = (): OgElement =>
  abs(
    { left: OG_LAYOUT.padLeft, bottom: 30, alignItems: 'center', gap: 18 },
    img(OG_LOGO_DATA_URI, 84, 84),
    box(
      { flexDirection: 'column' },
      box(
        {
          fontFamily: OG_FONT_FAMILY.body,
          fontWeight: 800,
          fontSize: 50,
          lineHeight: 1,
          letterSpacing: -1,
          color: OG_COLORS.text,
        },
        'AniDev'
      ),
      box(
        {
          marginTop: 6,
          fontFamily: OG_FONT_FAMILY.label,
          fontWeight: 700,
          fontSize: 22,
          color: OG_COLORS.ink,
        },
        OG_HOST_LABEL
      )
    )
  )
