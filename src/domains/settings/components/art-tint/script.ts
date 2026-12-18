/**
 * Paints the page with the colour of its artwork while `data-tint` is on `<html>`.
 *
 * @module domains/settings/components/art-tint/script
 * @remarks
 * Only a page that marks its artwork with `data-tint-art` (the detail pages of
 * anime, manga, songs, people, studios, magazines and artists) is tinted: the
 * home, the search and the rest keep the colours of the theme. An image of
 * another origin cannot be read, and then the theme stays too.
 */

const STYLE_ID = 'art-tint'
/** The full image of the artwork a page marks; never its blurred placeholder. */
const ART = '[data-tint-art] img[data-picture]'
/** Pixels per side the picture is shrunk to; enough for an average. */
const SAMPLE = 24

const clear = () => document.getElementById(STYLE_ID)?.remove()

const paint = async (image: HTMLImageElement) => {
  // Only a page that asks for the tint pays for the colour maths.
  const { buildTintCss, getArtColor } = await import('@settings/utils/art-tint')
  let color: string | undefined
  try {
    const canvas = document.createElement('canvas')
    canvas.width = SAMPLE
    canvas.height = SAMPLE
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return clear()
    context.drawImage(image, 0, 0, SAMPLE, SAMPLE)
    color = getArtColor(context.getImageData(0, 0, SAMPLE, SAMPLE).data)
  } catch {
    return clear()
  }
  if (!color) return clear()
  const root = document.documentElement
  const scheme = getComputedStyle(root).colorScheme.includes('light')
    ? 'light'
    : 'dark'
  let style = document.getElementById(STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.append(style)
  }
  style.textContent = buildTintCss(color, scheme)
}

/** Tints the page now, or takes the tint off. */
export const updateTint = () => {
  const image = document.documentElement.hasAttribute('data-tint')
    ? document.querySelector<HTMLImageElement>(ART)
    : null
  if (!image) return clear()
  if (image.complete && image.naturalWidth > 0) void paint(image)
  else image.addEventListener('load', () => void paint(image), { once: true })
}

/** Follows the choice and each new page. */
export const mountArtTint = () => {
  updateTint()
  for (const name of ['settings:applied', 'astro:page-load']) {
    document.addEventListener(name, updateTint)
  }
}
