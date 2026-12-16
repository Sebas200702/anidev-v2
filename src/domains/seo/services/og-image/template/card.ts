/**
 * Element tree of a 1200x630 Open Graph card.
 *
 * @module domains/seo/services/og-image/template/card
 * @remarks The card is the entity page's own first screen at thumbnail
 * scale: the site header (larger logo lockup), the banner with its fade,
 * the hero row overlapping it and the tab strip with the current tab
 * underlined. No decoration the site does not draw.
 */
import { OG_COLORS, OG_SIZE } from '@seo/constants/og-image'
import type { OgCard } from '../types'
import { banner } from './banner'
import { box, type OgElement } from './h'
import { header } from './header'
import { heroRow } from './hero'
import { tabStrip } from './tabs'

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
    banner(card),
    header(card),
    heroRow(card),
    tabStrip(card)
  )
