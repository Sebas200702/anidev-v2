/**
 * Prev/next behaviour of every shelf rail on the page.
 *
 * @module shared/components/shelf-rail/script
 * @remarks
 * One delegated click listener, so any number of rails share it and rails
 * swapped in by view transitions need no rebinding. Without JS the track
 * still scrolls natively (touch, wheel, keyboard).
 */
import {
  SHELF_RAIL_BUTTON_SELECTOR,
  SHELF_RAIL_SCROLL_RATIO,
  SHELF_RAIL_SELECTOR,
  SHELF_RAIL_TRACK_SELECTOR,
} from './constants'

/**
 * Listens for prev/next clicks under `root`.
 *
 * @param root - Event root (default `document`)
 * @returns Disposer that removes the listener
 */
export const initShelfRails = (
  root: Pick<Document, 'addEventListener' | 'removeEventListener'> = document
): (() => void) => {
  const onClick = (event: Event) => {
    const button = (event.target as Element | null)?.closest?.(
      SHELF_RAIL_BUTTON_SELECTOR
    ) as HTMLElement | null
    const track = button
      ?.closest(SHELF_RAIL_SELECTOR)
      ?.querySelector<HTMLElement>(SHELF_RAIL_TRACK_SELECTOR)
    if (!button || !track) return

    const direction = button.dataset.railScroll === 'prev' ? -1 : 1
    track.scrollBy({
      left: direction * track.clientWidth * SHELF_RAIL_SCROLL_RATIO,
      behavior: 'smooth',
    })
  }

  root.addEventListener('click', onClick)
  return () => root.removeEventListener('click', onClick)
}
