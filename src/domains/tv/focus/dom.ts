/**
 * What can take the focus on a TV page, and how it comes into view.
 *
 * @module domains/tv/focus/dom
 * @remarks
 * Any link, button or field works as is. Three attributes tune it:
 * - `data-tv-zone="row"`: left and right never leave it; `"column"`: up and
 *   down never leave it. Both remember the last element in focus.
 * - `data-tv-trap`: while it is on screen the focus stays inside.
 * - `data-tv-prefer`: where the focus lands on entering the page, or a zone
 *   for the first time (a zone also takes its current or checked element).
 *
 * A radio hidden under its label counts as the label.
 */

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/** Whether it is a choice that Enter does not press on its own. */
export const isChoice = (
  element: Element | null
): element is HTMLInputElement =>
  element instanceof HTMLInputElement && /^(checkbox|radio)$/.test(element.type)

/** What the viewer sees of an element: a hidden choice is its label. */
export const getBox = (element: HTMLElement): DOMRect =>
  (isChoice(element) && element.matches('.sr-only')
    ? (element.labels?.[0] ?? element)
    : element
  ).getBoundingClientRect()

const isShown = (element: HTMLElement): boolean => {
  if (element.closest('[inert],[hidden],[aria-hidden="true"]')) return false
  const { width, height } = getBox(element)
  // `sr-only` elements are 1px boxes: nobody would see the focus there.
  return width > 1 && height > 1
}

/** Where the focus may go: the last trap on screen, or the whole page. */
export const getScope = (doc: Document = document): HTMLElement =>
  [...doc.querySelectorAll<HTMLElement>('[data-tv-trap]')]
    .filter(isShown)
    .at(-1) ?? doc.body

/** Everything inside `scope` that can take the focus, in page order. */
export const getFocusables = (scope: HTMLElement): HTMLElement[] =>
  [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.tabIndex >= 0 && isShown(element)
  )

/** Zone an element belongs to. */
export const getZone = (element: Element): HTMLElement | null =>
  element.closest<HTMLElement>('[data-tv-zone]')

/** Whether the arrows move inside a text field instead of leaving it. */
export const isTextField = (
  element: Element | null
): element is HTMLInputElement | HTMLTextAreaElement =>
  element instanceof HTMLTextAreaElement ||
  (element instanceof HTMLInputElement &&
    !/^(button|checkbox|radio|submit|reset|range|image)$/.test(element.type))

/**
 * Brings an element into view: its rail scrolls sideways and the page scrolls
 * to center the whole row, so its heading is on screen too.
 *
 * @param isFast - The key is held down: no animation, or it would never end
 * @param block - `nearest` moves the page only as much as the row needs
 */
export const reveal = (
  element: HTMLElement,
  isFast = false,
  block: 'center' | 'nearest' = 'center'
): void => {
  const behavior = isFast ? 'instant' : 'smooth'
  const track = element.closest<HTMLElement>('[data-tv-track]')
  if (track) {
    const offset = getBox(element).left - track.getBoundingClientRect().left
    const start = Number.parseFloat(getComputedStyle(track).paddingLeft) || 0
    track.scrollTo({ left: track.scrollLeft + offset - start, behavior })
  }
  const row = element.closest<HTMLElement>('[data-tv-row]')
  // A section taller than the screen would leave the element out of it.
  const fits = row !== null && row.offsetHeight <= window.innerHeight
  ;(fits ? row : element).scrollIntoView({ block, inline: 'nearest', behavior })
}
