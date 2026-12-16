/**
 * Content row of the hero: image frame, title block and stat box.
 *
 * @module domains/seo/services/og-image/template/hero
 * @remarks `EntityHero`'s row overlapping the banner (`md:-mt-40
 * md:flex-row md:items-end`): the frame on the left, then the kicker, the
 * Kode Mono uppercase `h1`, the muted subtitle and the actions row, and the
 * stat box bottom-right.
 */
import { OG_COLORS, OG_LAYOUT, OG_SIZE } from '@seo/constants/og-image'
import { clampTitle } from '@seo/utils/og-image/clamp-title'
import type { OgCard } from '../types'
import { frame } from './frame'
import { abs, box, type OgElement } from './h'
import { actionsSlot } from './slot'
import { statBox, statOf, statWidth } from './stat'
import { body, kicker, mono } from './text'

const ROW_WIDTH = OG_SIZE.width - OG_LAYOUT.gutter * 2
const TEXT_LEFT = OG_LAYOUT.imageWidth + OG_LAYOUT.rowGap

const subtitleOf = (card: OgCard): string | undefined =>
  card.subtitle ?? (card.facts.length ? card.facts.join(' · ') : undefined)

const titleBlock = (card: OgCard, width: number): OgElement => {
  const lines = card.tabLabel ? 1 : 2
  const title = clampTitle(card.title, width, lines)
  const subtitle = subtitleOf(card)
  return box(
    { flexDirection: 'column', gap: 12, flex: 1, minWidth: 0 },
    card.kicker ? kicker(card.kicker) : null,
    box(
      mono(title.fontSize, OG_COLORS.text, 0, {
        lineHeight: 1.05,
        lineClamp: lines,
      }),
      title.text.toUpperCase()
    ),
    subtitle
      ? box(
          {
            ...body(22),
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          },
          subtitle
        )
      : null,
    actionsSlot(card, width)
  )
}

/** Without a tab strip (songs) the row sits where the strip would be. */
const rowBottom = (card: OgCard): number =>
  (card.nav?.length ?? 0) > 1
    ? OG_LAYOUT.rowBottom
    : OG_LAYOUT.tabsTop + OG_LAYOUT.tabsHeight - 8

/** The row, anchored to its bottom edge. */
export const heroRow = (card: OgCard): OgElement => {
  const stat = statOf(card)
  const reserved = stat ? statWidth(stat) + OG_LAYOUT.rowGap : 0
  return abs(
    {
      left: OG_LAYOUT.gutter,
      bottom: OG_SIZE.height - rowBottom(card),
      width: ROW_WIDTH,
      alignItems: 'flex-end',
      gap: OG_LAYOUT.rowGap,
    },
    frame(card),
    titleBlock(card, ROW_WIDTH - TEXT_LEFT - reserved),
    statBox(stat)
  )
}
