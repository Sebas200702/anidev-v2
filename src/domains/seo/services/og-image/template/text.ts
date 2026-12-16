/**
 * Text roles of the pages (`utilities.css`), as satori styles.
 *
 * @module domains/seo/services/og-image/template/text
 * @remarks Sizes are the page's at ~1.25x, like the rest of the hero.
 */
import type { CSSProperties } from 'react'
import { OG_COLORS, OG_FONT_FAMILY } from '@seo/constants/og-image'
import { box, type OgElement } from './h'

/** Kode Mono bold, uppercase, tracked (`font-label … uppercase`). */
export const mono = (
  size: number,
  color: string,
  tracking: number,
  style: CSSProperties = {}
): CSSProperties => ({
  fontFamily: OG_FONT_FAMILY.label,
  fontWeight: 700,
  fontSize: size,
  letterSpacing: size * tracking,
  color,
  ...style,
})

/** `.plate-label`: subtle mono micro-label, tracked 0.2em. */
export const plateLabel = (text: string, size = 14): OgElement =>
  box(mono(size, OG_COLORS.textSubtle, 0.2), text.toUpperCase())

/** `.kicker`: hairline plus accent-ink label above a title. */
export const kicker = (text: string): OgElement =>
  box(
    { alignItems: 'center', gap: 12 },
    box({ width: 30, height: 2, backgroundColor: OG_COLORS.ink }),
    box(
      mono(16, OG_COLORS.ink, 0.2, { whiteSpace: 'nowrap' }),
      text.toUpperCase()
    )
  )

/** Body copy in Nunito Sans (muted line under a title). */
export const body = (
  size: number,
  color: string = OG_COLORS.textMuted
): CSSProperties => ({
  fontFamily: OG_FONT_FAMILY.body,
  fontWeight: 400,
  fontSize: size,
  color,
})

/** Estimated width of a mono run (Kode Mono advances 0.6em). */
export const monoWidth = (text: string, size: number, tracking: number) =>
  Math.ceil(text.length * size * (0.6 + tracking))
