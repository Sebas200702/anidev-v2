/**
 * Art panel (poster, cover, logo or brand mark) with the hard shadow.
 *
 * @module domains/seo/services/og-image/template/art
 */
import {
  OG_COLORS,
  OG_FONT_FAMILY,
  OG_LOGO_DATA_URI,
  OG_SHADOW_OFFSET,
} from '@seo/constants/og-image'
import type { OgCard, OgShape } from '../types'
import { box, img, type OgElement } from './h'

/** Panel size per shape, in px. */
export const OG_ART_SIZE: Record<OgShape, { width: number; height: number }> = {
  portrait: { width: 330, height: 470 },
  square: { width: 440, height: 440 },
  logo: { width: 440, height: 300 },
  brand: { width: 400, height: 400 },
}

const monogram = (title: string): string =>
  title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0])
    .join('')
    .toUpperCase()

const content = ({ shape, poster, title }: OgCard): OgElement => {
  const { width, height } = OG_ART_SIZE[shape]
  if (shape === 'brand') return img(OG_LOGO_DATA_URI, 240, 240)
  if (poster) return img(poster, width, height)
  return box(
    {
      fontFamily: OG_FONT_FAMILY.label,
      fontWeight: 700,
      fontSize: 120,
      color: OG_COLORS.ink,
    },
    monogram(title)
  )
}

/** The framed art panel, offset-shadowed in the brand accent. */
export const artPanel = (card: OgCard): OgElement => {
  const { width, height } = OG_ART_SIZE[card.shape]
  const bare = card.poster !== null && card.shape !== 'logo'
  return box(
    {
      width,
      height,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: OG_COLORS.surfaceRaised,
      border: `2px solid ${OG_COLORS.border}`,
      borderRadius: 6,
      boxShadow: `${OG_SHADOW_OFFSET}px ${OG_SHADOW_OFFSET}px 0 0 ${OG_COLORS.accent}`,
      overflow: 'hidden',
      padding: bare ? 0 : 24,
    },
    content(card)
  )
}
