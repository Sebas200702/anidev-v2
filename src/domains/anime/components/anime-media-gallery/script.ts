/**
 * Client filter for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/script
 * @remarks
 * Progressive enhancement: without JS every tile shows (the "All" state).
 * Clicking a chip toggles `hidden` on tiles whose `data-media-kind` does not
 * match and keeps `aria-pressed` in sync on the chips.
 */
import type { GalleryFilterId } from './types'

const GALLERY_SELECTOR = '[data-media-gallery]'
const FILTER_SELECTOR = '[data-media-filter]'
const TILE_SELECTOR = '[data-media-kind]'

const applyFilter = (gallery: Element, filter: GalleryFilterId) => {
  gallery.querySelectorAll<HTMLElement>(FILTER_SELECTOR).forEach((chip) => {
    chip.setAttribute(
      'aria-pressed',
      String(chip.dataset.mediaFilter === filter)
    )
  })
  gallery.querySelectorAll<HTMLElement>(TILE_SELECTOR).forEach((tile) => {
    tile.hidden = filter !== 'all' && tile.dataset.mediaKind !== filter
  })
}

/**
 * Wires every media gallery currently in the DOM.
 *
 * @returns A disposer that removes the listeners
 *
 * @example
 * ```typescript
 * let dispose = initMediaGallery()
 * document.addEventListener('astro:page-load', () => {
 *   dispose()
 *   dispose = initMediaGallery()
 * })
 * ```
 */
export const initMediaGallery = (): (() => void) => {
  const controller = new AbortController()

  document.querySelectorAll(GALLERY_SELECTOR).forEach((gallery) => {
    gallery.addEventListener(
      'click',
      (event) => {
        const chip = (event.target as Element).closest<HTMLElement>(
          FILTER_SELECTOR
        )
        const filter = chip?.dataset.mediaFilter as GalleryFilterId | undefined
        if (filter) applyFilter(gallery, filter)
      },
      { signal: controller.signal }
    )
  })

  return () => controller.abort()
}
