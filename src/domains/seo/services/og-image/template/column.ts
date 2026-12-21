/**
 * Text column of the card, right of the art.
 *
 * @module domains/seo/services/og-image/template/column
 * @remarks Top to bottom: the kicker (section and the page's meta) or, on a
 * tab card, the tab label as the accent chip; the Kode Mono uppercase title;
 * the muted subtitle; the detail row. Centred vertically between the badge
 * and the bottom margin.
 */
import {
  OG_COLORS,
  OG_LAYOUT,
  OG_SECTION_LABELS,
  OG_SIZE,
} from '@seo/constants/og-image'
import { clampTitle } from '@seo/utils/og-image/clamp-title'
import type { OgCard } from '@seo/services/og-image/types'
import { OG_FRAME_SIZE } from './frame-size'
import { abs, box, type OgElement } from './h'
import { detailSlot } from './slot'
import { ONE_LINE, body, chip, kicker, mono, plateLabel } from './text'

/** Left edge and width of the column for the card's frame. */
export const columnBox = (card: OgCard) => {
  const left =
    OG_LAYOUT.gutter + OG_FRAME_SIZE[card.shape].width + OG_LAYOUT.textGap
  return { left, width: OG_SIZE.width - left - OG_LAYOUT.gutter }
}

/** `ANIME · TV · SPRING 1998`: the section, then the page's own kicker. */
const kickerText = (card: OgCard): string => {
  if (card.section === 'default') return card.kicker
  const label = OG_SECTION_LABELS[card.section]
  return card.kicker && !card.kicker.startsWith(label)
    ? `${label} · ${card.kicker}`
    : card.kicker || label
}

const subtitleOf = (card: OgCard): string | undefined =>
  card.subtitle ?? (card.facts.length ? card.facts.join(' · ') : undefined)

/** Tab chip, with the songs count beside it on the music tab. */
const tabHead = (card: OgCard, label: string): OgElement =>
  box(
    { alignItems: 'center', gap: 16 },
    chip(label, true),
    card.extra?.kind === 'songs' ? plateLabel(card.extra.label, 15) : null
  )

/** The column. */
export const column = (card: OgCard): OgElement => {
  const { left, width } = columnBox(card)
  const lines = card.extra?.kind === 'songs' ? 1 : 2
  const title = clampTitle(card.title, width, lines)
  const subtitle = card.extra ? undefined : subtitleOf(card)
  return abs(
    {
      left,
      width,
      top: card.shape === 'brand' ? OG_LAYOUT.textBottom : OG_LAYOUT.textTop,
      bottom: OG_LAYOUT.textBottom,
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 16,
    },
    card.tabLabel
      ? tabHead(card, card.tabLabel)
      : kicker(kickerText(card), width),
    box(
      mono(title.fontSize, OG_COLORS.text, 0, {
        lineHeight: 1.02,
        lineClamp: lines,
      }),
      title.text.toUpperCase()
    ),
    subtitle ? box({ ...body(26), ...ONE_LINE }, subtitle) : null,
    detailSlot(card, width)
  )
}
