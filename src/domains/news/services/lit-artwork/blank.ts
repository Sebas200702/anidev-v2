/**
 * Whether a picture holds next to nothing: a logo, or one flat colour.
 * Measured on the pixels of the crop the article shows. Coloured key art on a
 * white background is not one (RuriDragon: 62% white, 13% coloured).
 *
 * @module domains/news/services/lit-artwork/blank
 */

/** Share of one colour from which a colourless picture is a logo. */
const FLAT = 0.5
/** Share of coloured pixels up to which a picture reads as colourless. */
const COLOURLESS = 0.05
/** Share of one colour from which nothing else is left, coloured or not. */
const EMPTY = 0.95

/** @param pixels - Raw RGB */
export const isBlank = (pixels: Buffer): boolean => {
  const colours = new Map<number, number>()
  let coloured = 0
  for (let at = 0; at < pixels.length; at += 3) {
    const [r, g, b] = [pixels[at], pixels[at + 1], pixels[at + 2]]
    const colour = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    colours.set(colour, (colours.get(colour) ?? 0) + 1)
    if (Math.max(r, g, b) - Math.min(r, g, b) > 40) coloured++
  }
  const count = pixels.length / 3
  const flat = Math.max(...colours.values()) / count
  return flat >= EMPTY || (flat >= FLAT && coloured / count < COLOURLESS)
}
