/**
 * AniDev badge of the card: the header's lockup on a framed plate.
 *
 * @module domains/seo/services/og-image/template/badge
 * @remarks `Isotipo` plus the Kode Mono wordmark, on the surface with
 * `border-2 border-border-strong shadow-hard`, in the top-right corner. Sized
 * to stay legible when the card is shown ~500px wide.
 */
import {
  OG_COLORS,
  OG_LAYOUT,
  OG_LOGO_DATA_URI,
  OG_LOGO_RATIO,
  OG_RADIUS,
  OG_SHADOW,
} from '@seo/constants/og-image'
import { abs, box, img, type OgElement } from './h'
import { mono } from './text'

const MARK_HEIGHT = 48
const WORDMARK = 36

/** The badge, absolutely positioned top-right. */
export const badge = (): OgElement =>
  abs(
    {
      top: OG_LAYOUT.badgeTop,
      right: OG_LAYOUT.badgeRight,
      alignItems: 'center',
      gap: 16,
      padding: '12px 22px',
      backgroundColor: OG_COLORS.surface,
      border: `2px solid ${OG_COLORS.borderStrong}`,
      borderRadius: OG_RADIUS.editorial,
      boxShadow: OG_SHADOW.hard,
    },
    img(OG_LOGO_DATA_URI, Math.round(MARK_HEIGHT * OG_LOGO_RATIO), MARK_HEIGHT),
    box(mono(WORDMARK, OG_COLORS.text, -0.02, { lineHeight: 1 }), 'AniDev')
  )
