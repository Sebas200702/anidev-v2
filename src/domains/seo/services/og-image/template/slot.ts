/**
 * Detail row under the title: what the card adds beyond the name.
 *
 * @module domains/seo/services/og-image/template/slot
 * @remarks Overview: the stat box and the genre chips that fit beside it.
 * Tab: the tab's own detail — the cast / staff avatars, the theme rows, or
 * the tab's count in the stat box. A tab without detail draws nothing.
 */
import { OG_COLORS } from '@seo/constants/og-image'
import type { OgCard } from '@seo/services/og-image/types'
import { OG_AVATAR_SIZE } from './frame-size'
import { box, img, type OgElement } from './h'
import { songRows } from './songs'
import { statBox, statOf, statWidth } from './stat'
import { chip, monoWidth } from './text'

const GAP = 12
const AVATAR_GAP = 12
const AVATAR_BORDER = 3

const avatar = (src: string): OgElement => {
  const inner = OG_AVATAR_SIZE - AVATAR_BORDER * 2
  return box(
    {
      width: inner,
      height: inner,
      flexShrink: 0,
      borderRadius: 999,
      border: `${AVATAR_BORDER}px solid ${OG_COLORS.accent}`,
      backgroundColor: OG_COLORS.surface,
      overflow: 'hidden',
    },
    img(src, inner, inner, { borderRadius: 999 })
  )
}

/** Outer width of a genre chip. */
const chipWidth = (name: string) => monoWidth(name, 16, 0.16) + 36

/** Genre chips that fit after `used` px on one row. */
const fittingChips = (card: OgCard, used: number, width: number) =>
  (card.genres ?? []).filter((name) => {
    used += GAP + chipWidth(name)
    return used <= width
  })

/**
 * The detail row, or `null` when the card has none.
 *
 * @param width - Width of the text column, in px
 */
export const detailSlot = (card: OgCard, width: number): OgElement | null => {
  const extra = card.extra
  if (extra?.kind === 'avatars') {
    const fit = Math.floor((width + AVATAR_GAP) / (OG_AVATAR_SIZE + AVATAR_GAP))
    return box(
      { gap: AVATAR_GAP, marginTop: 6 },
      ...extra.images.slice(0, fit).map(avatar)
    )
  }
  if (extra?.kind === 'songs') return songRows(extra.songs, width)
  const stat = statOf(card)
  const used = stat ? statWidth(stat) : -GAP
  const chips = card.tab ? [] : fittingChips(card, used, width)
  if (!stat && chips.length === 0) return null
  return box(
    { alignItems: 'center', gap: GAP, marginTop: 8 },
    stat ? statBox(stat) : null,
    ...chips.map((name) => chip(name))
  )
}
