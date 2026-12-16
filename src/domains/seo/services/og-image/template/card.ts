/**
 * Element tree of a 1200x630 Open Graph card.
 *
 * @module domains/seo/services/og-image/template/card
 * @remarks Editorial dark layout: top rule in the brand accent, text column
 * (kicker, title, facts) on the left, framed art on the right, footer with
 * the AniDev mark and host.
 */
import {
  OG_COLORS,
  OG_FONT_FAMILY,
  OG_HOST_LABEL,
  OG_LOGO_DATA_URI,
  OG_SIZE,
} from '@seo/constants/og-image'
import { clampTitle } from '@seo/utils/og-image/clamp-title'
import type { OgCard } from '../types'
import { OG_ART_SIZE, artPanel } from './art'
import { box, img, type OgElement } from './h'

const PAD_LEFT = 64
const PAD_RIGHT = 84
const GAP = 56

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

const facts = (card: OgCard): OgElement | null =>
  card.facts.length
    ? box(
        {
          marginTop: 28,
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

const footer = (): OgElement =>
  box(
    {
      alignItems: 'center',
      gap: 14,
      borderTop: `2px solid ${OG_COLORS.border}`,
      paddingTop: 22,
    },
    img(OG_LOGO_DATA_URI, 44, 44),
    label(OG_HOST_LABEL, OG_COLORS.textMuted, 26)
  )

/** Builds the satori tree of a card. */
export const buildOgCard = (card: OgCard): OgElement => {
  const art = OG_ART_SIZE[card.shape]
  const textWidth = OG_SIZE.width - PAD_LEFT - PAD_RIGHT - art.width - GAP
  const title = clampTitle(card.title, textWidth)
  return box(
    {
      width: OG_SIZE.width,
      height: OG_SIZE.height,
      flexDirection: 'column',
      backgroundColor: OG_COLORS.surface,
      backgroundImage: `radial-gradient(circle at 88% 8%, ${OG_COLORS.glow} 0%, ${OG_COLORS.surface} 55%)`,
      borderTop: `8px solid ${OG_COLORS.accent}`,
    },
    box(
      {
        flex: 1,
        alignItems: 'center',
        padding: `0 ${PAD_RIGHT}px 0 ${PAD_LEFT}px`,
        gap: GAP,
      },
      box(
        { flex: 1, flexDirection: 'column', justifyContent: 'center' },
        kicker(card),
        box(
          {
            marginTop: 22,
            fontFamily: OG_FONT_FAMILY.body,
            fontWeight: 800,
            fontSize: title.fontSize,
            lineHeight: 1.04,
            letterSpacing: -1,
            color: OG_COLORS.text,
            lineClamp: 3,
          },
          title.text
        ),
        facts(card)
      ),
      artPanel(card)
    ),
    box(
      {
        padding: `0 ${PAD_RIGHT}px 34px ${PAD_LEFT}px`,
        flexDirection: 'column',
      },
      footer()
    )
  )
}
