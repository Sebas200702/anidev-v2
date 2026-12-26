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
import { getRailState } from './util'

/** Writes a rail's progress (`--p`) and dims the arrow of a reached end. */
export const syncShelfRail = (rail: HTMLElement): void => {
  const track = rail.querySelector<HTMLElement>(SHELF_RAIL_TRACK_SELECTOR)
  if (!track) return
  const { progress, atStart, atEnd } = getRailState(track)
  rail.style.setProperty('--p', progress.toFixed(3))
  for (const button of rail.querySelectorAll<HTMLButtonElement>(
    SHELF_RAIL_BUTTON_SELECTOR
  )) {
    button.disabled = button.dataset.railScroll === 'prev' ? atStart : atEnd
  }
}

/**
 * Listens for prev/next clicks under `root`.
 *
 * @param root - Event root (default `document`)
 * @returns Disposer that removes the listener
 */
export const initShelfRails = (
  root: Pick<Document, 'addEventListener' | 'removeEventListener'> &
    Partial<Pick<Document, 'querySelectorAll'>> = document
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

  const syncAll = () =>
    root
      .querySelectorAll?.<HTMLElement>(SHELF_RAIL_SELECTOR)
      .forEach(syncShelfRail)
  // `scroll` does not bubble: capture it for every track from the root.
  const onScroll = (event: Event) => {
    const track = event.target as Element | null
    const rail = track?.closest?.(SHELF_RAIL_SELECTOR)
    if (rail) syncShelfRail(rail as HTMLElement)
  }

  syncAll()
  root.addEventListener('click', onClick)
  root.addEventListener('scroll', onScroll, { capture: true, passive: true })
  globalThis.addEventListener?.('resize', syncAll)
  return () => {
    root.removeEventListener('click', onClick)
    root.removeEventListener('scroll', onScroll, { capture: true })
    globalThis.removeEventListener?.('resize', syncAll)
  }
}
