/**
 * Backdrop of the card: the entity's art, blurred and dimmed, under the
 * editorial hatch.
 *
 * @module domains/seo/services/og-image/template/backdrop
 * @remarks The loader blurs the banner (or, without one, the art itself);
 * here it is drawn faintly and faded into the surface from the left, so the
 * text column always sits on near-solid dark.
 */
import { OG_COLORS, OG_HATCH_DATA_URI, OG_SIZE } from '@seo/constants/og-image'
import type { OgCard } from '@seo/services/og-image/types'
import { abs, img, type OgElement } from './h'

const { width: W, height: H } = OG_SIZE

/** Opacity of the blurred art. */
const ART_OPACITY = 0.28

/** Surface on the left, letting the art through on the right. */
const FADE = `linear-gradient(to right, ${OG_COLORS.surface} 30%, rgba(18,18,18,0.55))`

/** Backdrop layers, bottom to top. */
export const backdrop = (card: OgCard): OgElement[] => [
  ...(card.backdrop
    ? [abs({ left: 0, top: 0, opacity: ART_OPACITY }, img(card.backdrop, W, H))]
    : []),
  abs({ left: 0, top: 0, width: W, height: H, backgroundImage: FADE }),
  abs({ left: 0, top: 0 }, img(OG_HATCH_DATA_URI, W, H)),
]
