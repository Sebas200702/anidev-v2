/**
 * Which home sections are raised dithered bands.
 *
 * @module domains/search/components/home-bands/bands
 * @remarks
 * Every other section is a band, so two bands never touch. The first band
 * carries the margin dither at the top right and the third at the bottom
 * right (from 1440px, `styles/band.css`).
 */

/** Value of a band's `data-band`: where its margin dither sits, if any. */
export type HomeBand = 'tr' | 'br' | 'plain'

const BAND_TONES: readonly HomeBand[] = ['tr', 'plain', 'br', 'plain']

/** Blocks that are never raised: client-filled or a band of their own. */
const UNBANDED_KEYS = new Set(['continue', 'search-cta'])

/**
 * Band of the section at a position of the page.
 *
 * @returns The `data-band` value, or `undefined` for a flat section
 *
 * @example
 * ```typescript
 * getBand(1) // 'tr'
 * ```
 */
export const getBand = (index: number): HomeBand | undefined =>
  index % 2 === 1
    ? BAND_TONES[((index - 1) / 2) % BAND_TONES.length]
    : undefined

/**
 * Marks the bands again from the order on screen: the preferences move and
 * hide sections with CSS, which the server-rendered marks cannot follow.
 *
 * @param root - Document (or fragment) holding the home sections
 * @param getStyle - Style reader (default `getComputedStyle`)
 */
export const paintHomeBands = (
  root: ParentNode = document,
  getStyle: (element: Element) => { order: string; display: string } = (
    element
  ) => getComputedStyle(element)
): void => {
  const blocks = Array.from(
    root.querySelectorAll<HTMLElement>('[data-home-section]')
  )
  for (const block of blocks) delete block.dataset.band
  blocks
    .filter(({ dataset }) => !UNBANDED_KEYS.has(dataset.homeSection ?? ''))
    .map((block) => ({ block, style: getStyle(block) }))
    .filter(({ style }) => style.display !== 'none')
    .sort((a, b) => (Number(a.style.order) || 0) - (Number(b.style.order) || 0))
    .forEach(({ block }, index) => {
      const band = getBand(index)
      if (band) block.dataset.band = band
    })
}
