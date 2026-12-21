/**
 * Stat box of the card: the page's `EntityStat` as a framed figure.
 *
 * @module domains/seo/services/og-image/template/stat
 * @remarks `border-2 border-border-strong bg-surface-raised shadow-hard
 * rounded-editorial`: the plate label, the figure in Kode Mono (a warning
 * star before scores) and the note in editorial ink.
 */
import { OG_COLORS, OG_RADIUS, OG_SHADOW } from '@seo/constants/og-image'
import type { OgCard, OgStat } from '@seo/services/og-image/types'
import { box, img, type OgElement } from './h'
import { IconStarFilled, iconUri } from './icons'
import { mono, monoWidth, plateLabel } from './text'

const VALUE = 46
const STAR = 34
const NOTE = 14
const PAD_X = 20

/**
 * Figure of the box: the tab's own count on a figure tab (episodes,
 * credits…), else the page's stat on the overview.
 */
export const statOf = (card: OgCard): OgStat | undefined => {
  const extra = card.extra
  if (extra?.kind === 'numeral' || extra?.kind === 'disc') {
    return { label: extra.label, value: extra.value }
  }
  return card.tab ? undefined : card.stat
}

/** Outer width of the box, to fit the chips beside it. */
export const statWidth = (stat: OgStat): number => {
  const value = monoWidth(stat.value, VALUE, 0) + (stat.isScore ? STAR + 10 : 0)
  const note = stat.note ? monoWidth(stat.note, NOTE, 0.2) + NOTE + 8 : 0
  const label = monoWidth(stat.label, 14, 0.2)
  return Math.max(value, note, label) + PAD_X * 2 + 4
}

/** The ink note; a `★` (no Kode Mono glyph) is drawn with the star icon. */
const note = (text: string): OgElement =>
  box(
    { alignItems: 'center', gap: 8 },
    ...text
      .toUpperCase()
      .split('★')
      .flatMap((part, index) => [
        index ? img(iconUri(IconStarFilled, OG_COLORS.ink), NOTE, NOTE) : null,
        part.trim() ? box(mono(NOTE, OG_COLORS.ink, 0.2), part.trim()) : null,
      ])
  )

/** The box. */
export const statBox = (stat: OgStat): OgElement =>
  box(
    {
      flexShrink: 0,
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 6,
      padding: `12px ${PAD_X}px`,
      border: `2px solid ${OG_COLORS.borderStrong}`,
      borderRadius: OG_RADIUS.editorial,
      backgroundColor: OG_COLORS.surfaceRaised,
      boxShadow: OG_SHADOW.hard,
    },
    plateLabel(stat.label),
    box(
      { alignItems: 'center', gap: 10 },
      stat.isScore
        ? img(iconUri(IconStarFilled, OG_COLORS.star), STAR, STAR)
        : null,
      box(mono(VALUE, OG_COLORS.text, 0, { lineHeight: 1 }), stat.value)
    ),
    stat.note ? note(stat.note) : null
  )
