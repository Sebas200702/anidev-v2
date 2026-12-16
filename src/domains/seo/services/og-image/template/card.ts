/**
 * Element tree of a 1200x630 Open Graph card.
 *
 * @module domains/seo/services/og-image/template/card
 * @remarks Dynamic editorial layout, all absolutely positioned layers: art
 * texture, diagonal brand slab with halftone and speed lines, bleeding logo
 * watermark, text column on the left, tilted art with badge and sticker on
 * the right, and a large logo lockup bottom-left.
 */
import {
  OG_COLORS,
  OG_FONT_FAMILY,
  OG_LAYOUT,
  OG_SIZE,
} from '@seo/constants/og-image'
import { clampTitle } from '@seo/utils/og-image/clamp-title'
import type { OgCard } from '../types'
import { artLayers } from './art'
import { avatarRow } from './extras'
import { abs, box, type OgElement } from './h'
import { backgroundLayers, lockup } from './layers'

const label = (text: string, color: string, size: number) =>
  box(
    {
      fontFamily: OG_FONT_FAMILY.label,
      fontWeight: 700,
      fontSize: size,
      color,
      letterSpacing: 1,
    },
    text
  )

const kicker = (card: OgCard): OgElement =>
  box(
    { alignItems: 'center', gap: 16 },
    label(card.kicker.split(' · ')[0], OG_COLORS.ink, 26),
    card.tabLabel
      ? box(
          {
            backgroundColor: OG_COLORS.accent,
            color: OG_COLORS.onAccent,
            fontFamily: OG_FONT_FAMILY.label,
            fontWeight: 700,
            fontSize: 22,
            padding: '5px 14px',
            borderRadius: 4,
            textTransform: 'uppercase',
          },
          card.tabLabel
        )
      : null
  )

const chips = (card: OgCard): OgElement | null =>
  card.genres?.length
    ? box(
        { gap: 10, marginTop: 22, flexWrap: 'wrap' },
        ...card.genres.map((genre) =>
          box(
            {
              fontFamily: OG_FONT_FAMILY.label,
              fontWeight: 700,
              fontSize: 18,
              color: OG_COLORS.ink,
              border: `2px solid ${OG_COLORS.accentBright}`,
              borderRadius: 4,
              padding: '3px 12px',
              textTransform: 'uppercase',
            },
            genre
          )
        )
      )
    : null

const facts = (card: OgCard): OgElement | null =>
  card.facts.length
    ? box(
        {
          marginTop: 22,
          fontFamily: OG_FONT_FAMILY.body,
          fontWeight: 400,
          fontSize: 28,
          lineHeight: 1.3,
          color: OG_COLORS.textMuted,
          lineClamp: 2,
        },
        card.facts.join('  ·  ')
      )
    : null

const textColumn = (card: OgCard): OgElement => {
  const crowded = Boolean(card.genres?.length) || card.extra?.kind === 'avatars'
  const title = clampTitle(card.title, OG_LAYOUT.textWidth, crowded ? 2 : 3)
  return abs(
    {
      left: OG_LAYOUT.padLeft,
      top: 40,
      width: OG_LAYOUT.textWidth,
      height: 450,
      flexDirection: 'column',
      justifyContent: 'center',
    },
    kicker(card),
    box(
      {
        marginTop: 20,
        fontFamily: OG_FONT_FAMILY.body,
        fontWeight: 800,
        fontSize: title.fontSize,
        lineHeight: 1.04,
        letterSpacing: -1,
        color: OG_COLORS.text,
        lineClamp: crowded ? 2 : 3,
      },
      title.text
    ),
    chips(card),
    facts(card),
    avatarRow(card)
  )
}

/** Builds the satori tree of a card. */
export const buildOgCard = (card: OgCard): OgElement =>
  box(
    {
      position: 'relative',
      width: OG_SIZE.width,
      height: OG_SIZE.height,
      backgroundColor: OG_COLORS.surface,
      overflow: 'hidden',
    },
    ...backgroundLayers(card),
    textColumn(card),
    ...artLayers(card),
    lockup()
  )
