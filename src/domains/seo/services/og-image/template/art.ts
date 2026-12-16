/**
 * Tilted art panel with the hard shadow, record and score badge.
 *
 * @module domains/seo/services/og-image/template/art
 */
import {
  OG_COLORS,
  OG_FONT_FAMILY,
  OG_LAYOUT,
  OG_LOGO_DATA_URI,
  OG_SHADOW_OFFSET,
  OG_VINYL_DATA_URI,
} from '@seo/constants/og-image'
import type { OgCard } from '../types'
import { badge, sticker } from './badges'
import { OG_ART_SIZE } from './art-size'
import { abs, box, img, type OgElement } from './h'

const { artCenter: C, artTilt } = OG_LAYOUT

export { OG_ART_SIZE } from './art-size'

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
  if (shape === 'brand') return img(OG_LOGO_DATA_URI, 230, 230)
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

/** Record peeking out from behind the art (songs and music tabs). */
const record = (card: OgCard): OgElement | null => {
  if (card.section !== 'music' && card.extra?.kind !== 'disc') return null
  const { width } = OG_ART_SIZE[card.shape]
  return abs(
    {
      left: C.x + width / 2 - 20 - 170,
      top: C.y - 170 + 30,
      transform: 'rotate(18deg)',
    },
    img(OG_VINYL_DATA_URI, 340, 340)
  )
}

/** The framed art panel, tilted, offset-shadowed in the brand accent. */
const panel = (card: OgCard): OgElement => {
  const { width, height } = OG_ART_SIZE[card.shape]
  const bare = card.poster !== null && card.shape !== 'logo'
  return abs(
    {
      left: C.x - width / 2,
      top: C.y - height / 2,
      width,
      height,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: OG_COLORS.surfaceRaised,
      border: `3px solid ${OG_COLORS.text}`,
      borderRadius: 6,
      boxShadow: `${OG_SHADOW_OFFSET}px ${OG_SHADOW_OFFSET}px 0 0 ${OG_COLORS.surface}`,
      overflow: 'hidden',
      padding: bare ? 0 : 24,
      transform: `rotate(${artTilt}deg)`,
    },
    content(card)
  )
}

/** Art, record, badge and sticker layers (absolute, over the slab). */
export const artLayers = (card: OgCard): OgNodeList => [
  record(card),
  panel(card),
  badge(card),
  sticker(card),
]

type OgNodeList = Array<OgElement | null>
