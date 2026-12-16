/**
 * Actions row of the hero: page buttons and tiles on the overview, the tab's
 * own section on a tab card.
 *
 * @module domains/seo/services/og-image/template/slot
 * @remarks Overview: `.button-primary` (Watch Now / Start Reading) and the
 * `GenreTag` tiles. Tab: the panel's `SectionHeading` (accent bar, mono
 * title, meta on the right over a hairline) and its content: the cast row
 * of `PersonAvatar`s, or the theme rows of `SearchSongCard`.
 */
import { OG_COLORS, OG_RADIUS, OG_SHADOW } from '@seo/constants/og-image'
import type { OgCard } from '../types'
import { OG_AVATAR_SIZE } from './frame-size'
import { box, img, type OgElement } from './h'
import { IconPlayerPlay, genreIcon, iconUri } from './icons'
import { songRows } from './songs'
import { mono, monoWidth, plateLabel } from './text'

const button = (label: string): OgElement =>
  box(
    {
      alignItems: 'center',
      gap: 12,
      padding: '13px 26px',
      backgroundColor: OG_COLORS.accent,
      border: `2px solid ${OG_COLORS.borderStrong}`,
      borderRadius: OG_RADIUS.editorial,
      boxShadow: OG_SHADOW.hardSm,
    },
    img(iconUri(IconPlayerPlay, OG_COLORS.text), 22, 22),
    box(mono(17, OG_COLORS.text, 0.18), label.toUpperCase())
  )

const genreTile = (name: string): OgElement =>
  box(
    {
      alignItems: 'center',
      gap: 12,
      padding: '7px 16px 7px 7px',
      border: `1px solid ${OG_COLORS.border}`,
      borderRadius: OG_RADIUS.editorial,
      backgroundColor: OG_COLORS.surface,
    },
    box(
      {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: OG_COLORS.brand950,
        border: `1px solid ${OG_COLORS.brand900}`,
        borderRadius: OG_RADIUS.editorial,
      },
      img(iconUri(genreIcon(name), OG_COLORS.ink, 1.75), 20, 20)
    ),
    box(mono(14, OG_COLORS.text, 0.1), name.toUpperCase())
  )

/** `SectionHeading`: accent bar, title, meta, hairline below. */
const heading = (title: string, meta?: string): OgElement =>
  box(
    {
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      paddingBottom: 12,
      borderBottom: `1px solid ${OG_COLORS.border}`,
    },
    box(
      { alignItems: 'center', gap: 14 },
      box({ width: 5, height: 22, backgroundColor: OG_COLORS.accent }),
      box(mono(22, OG_COLORS.text, 0.12), title.toUpperCase())
    ),
    meta ? plateLabel(meta) : null
  )

const avatar = (src: string): OgElement =>
  box(
    {
      width: OG_AVATAR_SIZE - 6,
      height: OG_AVATAR_SIZE - 6,
      flexShrink: 0,
      borderRadius: 999,
      border: `3px solid ${OG_COLORS.accent}`,
      backgroundColor: OG_COLORS.surface,
      overflow: 'hidden',
    },
    img(src, OG_AVATAR_SIZE - 6, OG_AVATAR_SIZE - 6, { borderRadius: 999 })
  )

const GAP = 14

/** Outer widths of the overview items, to keep them on one row. */
const buttonWidth = (label: string) => monoWidth(label, 17, 0.18) + 92
const tileWidth = (name: string) => monoWidth(name, 14, 0.1) + 78

const tabBody = (card: OgCard, width: number): OgElement | null => {
  const extra = card.extra
  if (extra?.kind === 'avatars') {
    const fit = Math.floor((width + GAP) / (OG_AVATAR_SIZE + GAP))
    return box({ gap: GAP }, ...extra.images.slice(0, fit).map(avatar))
  }
  if (extra?.kind === 'songs') return songRows(extra.songs)
  return null
}

/** Meta of the heading; figure tabs already show theirs in the stat box. */
const metaOf = (card: OgCard): string | undefined =>
  card.extra?.kind === 'songs' ? card.extra.label : undefined

/** Genre tiles that fit beside the button on one row. */
const fittingTiles = (card: OgCard, width: number): string[] => {
  let used = card.cta ? buttonWidth(card.cta) : -GAP
  return (card.genres ?? []).filter((name) => {
    used += GAP + tileWidth(name)
    return used <= width
  })
}

/**
 * The row under the title, or `null` when the hero has none.
 *
 * @param width - Width of the title block, in px
 */
export const actionsSlot = (card: OgCard, width: number): OgElement | null => {
  if (card.tabLabel) {
    return box(
      { flexDirection: 'column', gap: 16, marginTop: 10 },
      heading(card.tabLabel, metaOf(card)),
      tabBody(card, width)
    )
  }
  const tiles = fittingTiles(card, width).map(genreTile)
  if (!card.cta && tiles.length === 0) return null
  return box(
    { alignItems: 'center', gap: GAP, marginTop: 14 },
    card.cta ? button(card.cta) : null,
    ...tiles
  )
}
