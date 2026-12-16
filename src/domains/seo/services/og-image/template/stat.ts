/**
 * Stat box of the hero, as `EntityHero` / `AnimeHero` draw it.
 *
 * @module domains/seo/services/og-image/template/stat
 * @remarks `border-2 border-border-strong bg-surface-raised shadow-hard-sm
 * rounded-editorial`, right-aligned: the plate label, the figure in Kode
 * Mono (a warning star before scores), the note in editorial ink.
 */
import { OG_COLORS, OG_RADIUS, OG_SHADOW } from '@seo/constants/og-image'
import type { OgCard, OgStat } from '../types'
import { box, img, type OgElement } from './h'
import { IconStarFilled, iconUri } from './icons'
import { mono, monoWidth, plateLabel } from './text'

const VALUE = 48
const STAR = 38
const NOTE = 15
const PAD_X = 24

/**
 * Figure of the box: the tab's own count on a figure tab (episodes,
 * credits…), else the page's stat.
 */
export const statOf = (card: OgCard): OgStat | undefined => {
  const extra = card.extra
  if (extra?.kind === 'numeral' || extra?.kind === 'disc') {
    return { label: extra.label, value: extra.value }
  }
  return card.stat
}

/** Outer width of the box, to fit the title beside it. */
export const statWidth = (stat: OgStat | undefined): number => {
  if (!stat) return 0
  const value = monoWidth(stat.value, VALUE, 0) + (stat.isScore ? STAR + 12 : 0)
  const note = stat.note ? monoWidth(stat.note, NOTE, 0.2) : 0
  const label = monoWidth(stat.label, 14, 0.2)
  return Math.max(value, note, label) + PAD_X * 2 + 4
}

/**
 * The ink note; a `★` (no Kode Mono glyph) is drawn with the star icon.
 */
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

/** The box, or `null` without a stat. */
export const statBox = (stat: OgStat | undefined): OgElement | null =>
  stat
    ? box(
        {
          flexShrink: 0,
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 8,
          padding: `16px ${PAD_X}px`,
          border: `2px solid ${OG_COLORS.borderStrong}`,
          borderRadius: OG_RADIUS.editorial,
          backgroundColor: OG_COLORS.surfaceRaised,
          boxShadow: OG_SHADOW.hardSm,
        },
        plateLabel(stat.label),
        box(
          { alignItems: 'center', gap: 12 },
          stat.isScore
            ? img(iconUri(IconStarFilled, OG_COLORS.star), STAR, STAR)
            : null,
          box(mono(VALUE, OG_COLORS.text, 0, { lineHeight: 1 }), stat.value)
        ),
        stat.note ? note(stat.note) : null
      )
    : null
