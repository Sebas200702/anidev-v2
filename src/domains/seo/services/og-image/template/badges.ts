/**
 * Score badge and count sticker pinned to the art panel.
 *
 * @module domains/seo/services/og-image/template/badges
 */
import {
  OG_COLORS,
  OG_FONT_FAMILY,
  OG_LAYOUT,
  OG_STARBURST_DATA_URI,
} from '@seo/constants/og-image'
import type { OgCard } from '../types'
import { OG_ART_SIZE } from './art-size'
import { abs, box, img, type OgElement } from './h'

const { artCenter: C } = OG_LAYOUT

/** Starburst with the score, pinned to the panel's top-left corner. */
export const badge = (card: OgCard): OgElement | null => {
  if (!card.score) return null
  const { width, height } = OG_ART_SIZE[card.shape]
  return abs(
    {
      left: C.x - width / 2 - 58,
      top: C.y - height / 2 - 26,
      width: 150,
      height: 150,
      alignItems: 'center',
      justifyContent: 'center',
      transform: 'rotate(-12deg)',
    },
    abs({ left: 0, top: 0 }, img(OG_STARBURST_DATA_URI, 150, 150)),
    abs(
      {
        left: 0,
        top: 0,
        width: 140,
        height: 140,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: OG_FONT_FAMILY.label,
        fontWeight: 700,
        color: OG_COLORS.surface,
      },
      box({ fontSize: 15 }, 'SCORE'),
      box({ fontSize: 34, lineHeight: 1 }, card.score)
    )
  )
}

/** Big numeral / count sticker at the panel's bottom-left corner. */
export const sticker = (card: OgCard): OgElement | null => {
  const extra = card.extra
  if (!extra || extra.kind === 'avatars') return null
  const { width, height } = OG_ART_SIZE[card.shape]
  return abs(
    {
      left: C.x - width / 2 - 70,
      top: C.y + height / 2 - 96,
      flexDirection: 'column',
      alignItems: 'flex-start',
      padding: '8px 20px 12px',
      backgroundColor: OG_COLORS.surface,
      border: `3px solid ${OG_COLORS.highlight}`,
      borderRadius: 6,
      boxShadow: `8px 8px 0 0 ${OG_COLORS.highlight}`,
      transform: 'rotate(-5deg)',
      fontFamily: OG_FONT_FAMILY.label,
      fontWeight: 700,
    },
    box(
      { fontSize: 78, lineHeight: 1, color: OG_COLORS.highlight },
      extra.kind === 'numeral' ? extra.value : extra.value
    ),
    box({ fontSize: 20, color: OG_COLORS.text }, extra.label)
  )
}
