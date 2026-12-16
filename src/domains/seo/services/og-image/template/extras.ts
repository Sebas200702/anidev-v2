/**
 * Avatar row of the tab cards.
 *
 * @module domains/seo/services/og-image/template/extras
 */
import { OG_COLORS, OG_FONT_FAMILY } from '@seo/constants/og-image'
import type { OgCard } from '../types'
import { box, img, type OgElement } from './h'

/** Diameter of an avatar, in px. */
export const OG_AVATAR_SIZE = 88
const OVERLAP = 22

/** Overlapping circular avatars with a label, or `null` without them. */
export const avatarRow = (card: OgCard): OgElement | null => {
  const extra = card.extra
  if (extra?.kind !== 'avatars' || extra.images.length < 2) return null
  return box(
    { alignItems: 'center', marginTop: 26 },
    ...extra.images.map((src, index) =>
      box(
        {
          marginLeft: index === 0 ? 0 : -OVERLAP,
          width: OG_AVATAR_SIZE + 8,
          height: OG_AVATAR_SIZE + 8,
          borderRadius: 999,
          border: `4px solid ${OG_COLORS.surface}`,
          boxShadow: `3px 3px 0 0 ${OG_COLORS.accent}`,
          overflow: 'hidden',
        },
        img(src, OG_AVATAR_SIZE, OG_AVATAR_SIZE, { borderRadius: 999 })
      )
    ),
    box(
      {
        marginLeft: 18,
        fontFamily: OG_FONT_FAMILY.label,
        fontWeight: 700,
        fontSize: 22,
        color: OG_COLORS.ink,
      },
      `+ ${extra.label}`
    )
  )
}
