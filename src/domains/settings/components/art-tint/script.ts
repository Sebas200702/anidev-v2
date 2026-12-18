/**
 * Paints the page with the colour of its artwork while `data-tint` is on `<html>`.
 *
 * @module domains/settings/components/art-tint/script
 * @remarks
 * Only a page that marks its artwork with `data-tint-art` (the detail pages of
 * anime, manga, people, studios, magazines and artists) is tinted: the
 * home, the search and the rest keep the colours of the theme. An image of
 * another origin cannot be read, and then the theme stays too.
 */

const STYLE_ID = 'art-tint'
/** Artwork that only counts when the first one has no colour (e.g. a grey placeholder portrait). */
const FALLBACK_ART = '[data-tint-art="fallback"] img[data-picture]'
/** Pixels per side the picture is shrunk to; enough for an average. */
const SAMPLE = 24

const clear = () => document.getElementById(STYLE_ID)?.remove()

/**
 * The images a page marks for the tint, best first: its own artwork, then the
 * backdrop marked `fallback` for when the artwork has no colour.
 */
export const findArtImages = (root: ParentNode): HTMLImageElement[] => [
  ...root.querySelectorAll<HTMLImageElement>(
    '[data-tint-art]:not([data-tint-art="fallback"]) img[data-picture]'
  ),
  ...root.querySelectorAll<HTMLImageElement>(FALLBACK_ART),
]

const readColor = async (image: HTMLImageElement) => {
  const { getArtColor } = await import('@settings/utils/art-tint')
  try {
    const canvas = document.createElement('canvas')
    canvas.width = SAMPLE
    canvas.height = SAMPLE
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return undefined
    context.drawImage(image, 0, 0, SAMPLE, SAMPLE)
    return getArtColor(context.getImageData(0, 0, SAMPLE, SAMPLE).data)
  } catch {
    return undefined
  }
}

const whenLoaded = (image: HTMLImageElement) =>
  new Promise<boolean>((resolve) => {
    if (image.complete) return resolve(image.naturalWidth > 0)
    image.addEventListener('load', () => resolve(true), { once: true })
    image.addEventListener('error', () => resolve(false), { once: true })
  })

const paint = async (images: HTMLImageElement[]) => {
  // Only a page that asks for the tint pays for the colour maths.
  const { buildTintCss } = await import('@settings/utils/art-tint')
  let color: string | undefined
  for (const image of images) {
    if (!(await whenLoaded(image))) continue
    color = await readColor(image)
    if (color) break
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
  const images =
    document.documentElement.dataset.tint !== undefined
      ? findArtImages(document)
      : []
  if (images.length === 0) return clear()
  void paint(images)
}

/** Follows the choice and each new page. */
export const mountArtTint = () => {
  updateTint()
  for (const name of ['settings:applied', 'astro:page-load']) {
    document.addEventListener(name, updateTint)
  }
}
