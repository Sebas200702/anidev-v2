/**
 * Title fitting for the cards: the page's `h1`, Kode Mono Bold uppercase.
 *
 * @module domains/seo/utils/og-image/clamp-title
 */

/** Font sizes tried from the largest, in px (the card's poster title). */
const FONT_SIZES = [92, 80, 68, 58, 50, 44] as const
const DEFAULT_MAX_LINES = 2
/** Advance of Kode Mono Bold (monospace), as a share of the size. */
const GLYPH_WIDTH = 0.6

const countLines = (words: string[], charsPerLine: number): number => {
  let lines = 1
  let used = 0
  for (const word of words) {
    const needed = used === 0 ? word.length : used + 1 + word.length
    if (needed <= charsPerLine || used === 0) {
      used = needed
    } else {
      lines += 1
      used = word.length
    }
  }
  return lines
}

const truncate = (words: string[], limit: number): string => {
  const kept: string[] = []
  let length = 0
  for (const word of words) {
    const next = length + (kept.length ? 1 : 0) + word.length
    if (next > limit - 1) break
    kept.push(word)
    length = next
  }
  return `${kept.length ? kept.join(' ') : words[0]?.slice(0, limit - 1)}…`
}

/**
 * Picks the largest size that fits in `maxLines` (2 by default); when even the smallest
 * does not, cuts the title on a word boundary and adds an ellipsis.
 *
 * @param title - Raw entity title
 * @param widthPx - Width of the text column in px
 * @param maxLines - Lines the title may take
 * @returns Normalized text and the font size to render it at
 */
export const clampTitle = (
  title: string,
  widthPx: number,
  maxLines: number = DEFAULT_MAX_LINES
): { text: string; fontSize: number } => {
  const text = title.replace(/\s+/g, ' ').trim()
  const words = text.split(' ').filter(Boolean)
  for (const fontSize of FONT_SIZES) {
    const charsPerLine = Math.floor(widthPx / (fontSize * GLYPH_WIDTH))
    if (countLines(words, charsPerLine) <= maxLines) return { text, fontSize }
  }
  const fontSize = FONT_SIZES.at(-1) ?? FONT_SIZES[0]
  const budget = Math.floor(widthPx / (fontSize * GLYPH_WIDTH)) * maxLines
  return { text: truncate(words, budget - 6), fontSize }
}
