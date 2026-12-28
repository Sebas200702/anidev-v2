/**
 * The raised band of the home, and the blocks that follow a section.
 *
 * @module domains/search/components/home-bands/bands
 * @remarks
 * Only Trending now is a band (`styles/band.css`). The Discord invite and the
 * "More shelves" rule have no preference key, so after the preferences move
 * the sections with CSS `order` they are placed again from the client.
 */

/** Value of a band's `data-band`: where its margin dither sits. */
export type HomeBand = 'tr'

/**
 * Band of a section.
 *
 * @returns The `data-band` value, or `undefined` for a flat section
 *
 * @example
 * ```typescript
 * getBand('dossier') // 'tr'
 * ```
 */
export const getBand = (key: string): HomeBand | undefined =>
  key === 'dossier' ? 'tr' : undefined

/**
 * Gives every `[data-home-follows]` block the CSS order of the element before
 * it, so it stays behind it; a `[data-home-divider]` is hidden once any
 * section was moved, as it would no longer mark anything.
 *
 * @param root - Document (or fragment) holding the home sections
 * @param getStyle - Style reader (default `getComputedStyle`)
 */
export const followHomeOrder = (
  root: ParentNode = document,
  getStyle: (element: Element) => { order: string } = (element) =>
    getComputedStyle(element)
): void => {
  const orderOf = (element: Element) => Number(getStyle(element).order) || 0
  const isMoved = Array.from(
    root.querySelectorAll<HTMLElement>('[data-home-section]')
  ).some((section) => {
    const order = orderOf(section)
    return order > 0 && section.dataset.homeSection !== 'search-cta'
  })
  for (const block of root.querySelectorAll<HTMLElement>(
    '[data-home-follows]'
  )) {
    const anchor = block.previousElementSibling
    const order = anchor ? orderOf(anchor) : 0
    block.style.order = order ? String(order) : ''
    if ('homeDivider' in block.dataset) block.hidden = isMoved
  }
}
