/**
 * Header bar of the card: the site header's logo lockup and catalog nav.
 *
 * @module domains/seo/services/og-image/template/header
 * @remarks `shared/components/header`: the `Isotipo` beside the bold
 * `AniDev` wordmark (Kode Mono, `tracking-tight`), drawn ~1.45x the page's
 * `h-9` / `text-[22px]` so the brand leads the card; the catalog links on
 * the right, the current catalog in editorial ink (`aria-current`).
 */
import { HEADER_NAV } from '@components/header/constants'
import {
  OG_COLORS,
  OG_LAYOUT,
  OG_LOGO_DATA_URI,
  OG_LOGO_RATIO,
  OG_SIZE,
} from '@seo/constants/og-image'
import type { OgCard } from '../types'
import { abs, box, img, type OgElement } from './h'
import { mono } from './text'

const MARK_HEIGHT = 54

/** Catalog link the page marks current, per section. */
const CURRENT: Partial<Record<OgCard['section'], string>> = {
  anime: 'Anime',
  studio: 'Anime',
  manga: 'Manga',
  magazine: 'Manga',
  music: 'Music',
  artist: 'Music',
  character: 'Characters',
}

/** The lockup: mark and wordmark. */
const lockup = (): OgElement =>
  box(
    { alignItems: 'center', gap: 18 },
    img(OG_LOGO_DATA_URI, Math.round(MARK_HEIGHT * OG_LOGO_RATIO), MARK_HEIGHT),
    box(
      mono(40, OG_COLORS.text, -0.02, { lineHeight: 1, marginTop: 2 }),
      'AniDev'
    )
  )

const nav = (section: OgCard['section']): OgElement =>
  box(
    { alignItems: 'center', gap: 30 },
    ...HEADER_NAV.map(({ label }) =>
      box(
        mono(
          18,
          CURRENT[section] === label ? OG_COLORS.ink : OG_COLORS.text,
          0
        ),
        label
      )
    )
  )

/** Header bar across the top of the card. */
export const header = (card: OgCard): OgElement =>
  abs(
    {
      left: OG_LAYOUT.gutter,
      top: 0,
      width: OG_SIZE.width - OG_LAYOUT.gutter * 2,
      height: OG_LAYOUT.headerHeight,
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    lockup(),
    nav(card.section)
  )
