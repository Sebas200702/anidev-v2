/**
 * Tab strip of the card, as `EntityTabs` / `AnimeSectionNav` draw it.
 *
 * @module domains/seo/services/og-image/template/tabs
 * @remarks Mono labels tracked 0.18em, muted; the current tab in
 * `on-surface` over the accent underline (`aria-current="page"`); counts in
 * the subtle colour; a hairline under the whole strip. Long strips are
 * clipped at the gutter, like the page's horizontal scroll.
 */
import { OG_COLORS, OG_LAYOUT, OG_SIZE } from '@seo/constants/og-image'
import type { OgCard, OgNavTab } from '../types'
import { abs, box, img, type OgElement } from './h'
import { iconUri, tabIcon } from './icons'
import { mono } from './text'

const SIZE = 14

const tab = (card: OgCard, entry: OgNavTab, active: boolean): OgElement => {
  const color = active ? OG_COLORS.text : OG_COLORS.textMuted
  const Icon = tabIcon(card.section, entry.id)
  return box(
    {
      flexShrink: 0,
      alignItems: 'center',
      gap: 9,
      height: OG_LAYOUT.tabsHeight,
      padding: '0 13px',
      borderBottom: `3px solid ${active ? OG_COLORS.accent : 'transparent'}`,
    },
    Icon ? img(iconUri(Icon, color), 18, 18) : null,
    box(mono(SIZE, color, 0.18), entry.label.toUpperCase()),
    entry.count
      ? box(
          mono(SIZE, OG_COLORS.textSubtle, 0.1),
          entry.count.toLocaleString('en-US')
        )
      : null
  )
}

/** The strip, or `null` for a page without tabs. */
export const tabStrip = (card: OgCard): OgElement | null => {
  const nav = card.nav ?? []
  if (nav.length < 2) return null
  const current = card.tab ?? 'overview'
  return abs(
    {
      left: OG_LAYOUT.gutter,
      top: OG_LAYOUT.tabsTop,
      width: OG_SIZE.width - OG_LAYOUT.gutter * 2,
      height: OG_LAYOUT.tabsHeight + 1,
      gap: 2,
      overflow: 'hidden',
      borderBottom: `1px solid ${OG_COLORS.border}`,
    },
    ...nav.map((entry) => tab(card, entry, entry.id === current))
  )
}
