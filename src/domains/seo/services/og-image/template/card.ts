/**
 * Element tree of a 1200x630 Open Graph card.
 *
 * @module domains/seo/services/og-image/template/card
 * @remarks A standalone poster, not a replica of the page: the entity's art
 * large on the left with a hard blue offset shadow, a blurred and dimmed
 * backdrop under the editorial hatch, the uppercase Kode Mono title with its
 * kicker or tab chip, the detail row, and the AniDev badge top-right. The
 * branded default carries the lockup in the frame, so it drops the badge.
 */
import { OG_COLORS, OG_SIZE } from '@seo/constants/og-image'
import type { OgCard } from '@seo/services/og-image/types'
import { backdrop } from './backdrop'
import { badge } from './badge'
import { column } from './column'
import { frame } from './frame'
import { box, type OgElement } from './h'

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
    ...backdrop(card),
    frame(card),
    column(card),
    card.shape === 'brand' ? null : badge()
  )
