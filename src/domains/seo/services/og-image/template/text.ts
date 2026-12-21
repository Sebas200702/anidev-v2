/**
 * Text roles of the pages (`utilities.css`), as satori styles.
 *
 * @module domains/seo/services/og-image/template/text
 */
import type { CSSProperties } from 'react'
import { OG_COLORS, OG_FONT_FAMILY, OG_RADIUS } from '@seo/constants/og-image'
import { box, type OgElement } from './h'

/** One line, cut with an ellipsis. */
export const ONE_LINE: CSSProperties = {
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
}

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

/** `.kicker`: hairline plus accent-ink label above a title, one line. */
export const kicker = (text: string, width: number): OgElement =>
  box(
    { alignItems: 'center', gap: 12, width },
    box({
      width: 34,
      height: 2,
      flexShrink: 0,
      backgroundColor: OG_COLORS.ink,
    }),
    box(mono(17, OG_COLORS.ink, 0.2, ONE_LINE), text.toUpperCase())
  )

/**
 * Editorial chip: the accent-filled tab label, or the quiet brand-950 genre
 * chip.
 */
export const chip = (text: string, filled = false): OgElement =>
  box(
    mono(16, filled ? OG_COLORS.onAccent : OG_COLORS.ink, 0.16, {
      flexShrink: 0,
      padding: '7px 14px',
      border: `2px solid ${filled ? OG_COLORS.accent : OG_COLORS.brand900}`,
      borderRadius: OG_RADIUS.editorial,
      backgroundColor: filled ? OG_COLORS.accent : OG_COLORS.brand950,
    }),
    text.toUpperCase()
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
