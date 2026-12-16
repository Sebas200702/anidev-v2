/**
 * Banner of the hero, as `EntityHero` composes it.
 *
 * @module domains/seo/services/og-image/template/banner
 * @remarks Three cases, like the page: a real banner drawn as is; the
 * entity's own art enlarged and blurred at 60 % opacity on the raised
 * surface; or, without art, the brand-tinted gradient with its faint
 * diagonal hatch. All three sit under the page's bottom-up fade
 * (`from-surface via-surface/70 to-transparent`).
 */
import {
  OG_BANNER_HATCH_DATA_URI,
  OG_BANNER_HEIGHT,
  OG_COLORS,
  OG_LAYOUT,
  OG_SIZE,
} from '@seo/constants/og-image'
import type { OgCard } from '../types'
import { abs, img, type OgElement } from './h'

const { width: W } = OG_SIZE
const H = OG_BANNER_HEIGHT

/** `from-brand-900/50 via-surface-raised to-surface-raised` (to bottom right). */
const GRADIENT = `linear-gradient(to bottom right, rgba(11,41,96,0.5), ${OG_COLORS.surfaceRaised} 50%, ${OG_COLORS.surfaceRaised})`

/** `bg-linear-to-t from-surface via-surface/70 to-transparent`. */
const FADE = `linear-gradient(to top, ${OG_COLORS.surface}, rgba(18,18,18,0.7) 50%, rgba(18,18,18,0))`

const art = (card: OgCard): OgElement =>
  card.backdrop
    ? abs(
        { left: 0, top: 0, opacity: card.backdropIsArt ? 0.6 : 1 },
        img(card.backdrop, W, H)
      )
    : abs({ left: 0, top: 0 }, img(OG_BANNER_HATCH_DATA_URI, W, H))

/** The banner band under the header. */
export const banner = (card: OgCard): OgElement =>
  abs(
    {
      left: 0,
      top: OG_LAYOUT.headerHeight,
      width: W,
      height: H,
      overflow: 'hidden',
      backgroundColor: OG_COLORS.surfaceRaised,
      backgroundImage: card.backdrop ? undefined : GRADIENT,
    },
    art(card),
    abs({ left: 0, top: 0, width: W, height: H, backgroundImage: FADE })
  )
