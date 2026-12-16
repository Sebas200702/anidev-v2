/**
 * Reads the current page's dock elements.
 *
 * @module domains/player/components/MediaShell/dock-scan
 */
import type { MediaItem } from '@player/types'
import { parseDockItem } from '@player/utils/dock-item'

/** Elements of the current page's dock. */
export interface DockRefs {
  element: HTMLElement | null
  item: MediaItem | null
  /** Slot for the docked control bar. */
  bar: HTMLElement | null
  /** Slot for the side queue. */
  queue: HTMLElement | null
  /** Slot for the phone queue peek (below `lg`). */
  peek: HTMLElement | null
  /** Chapter artwork frame, filled with the reader's second page (the first is usually credits). */
  artwork: HTMLElement | null
}

export const EMPTY: DockRefs = {
  element: null,
  item: null,
  bar: null,
  queue: null,
  peek: null,
  artwork: null,
}

export const scanDock = (): DockRefs => {
  const element = document.querySelector<HTMLElement>('[data-player-dock]')
  return {
    element,
    item: parseDockItem(element?.dataset.item),
    bar: document.querySelector('[data-player-dock-bar]'),
    queue: document.querySelector('[data-player-queue]'),
    peek: document.querySelector('[data-player-queue-peek]'),
    artwork: document.querySelector('[data-item-artwork]'),
  }
}

/**
 * Dock of the page already in the DOM, `EMPTY` on the server.
 *
 * The slots only feed portals, which React never matches against the server
 * markup, so reading them in the first client render cannot mismatch; the
 * queue column then paints with the shell instead of after an effect.
 */
export const readInitialDock = (): DockRefs =>
  typeof document === 'undefined' ? EMPTY : scanDock()
