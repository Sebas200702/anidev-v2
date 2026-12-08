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

let disposeCurrent: (() => void) | undefined

const onClick = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return
  const chip = event.target.closest<HTMLElement>(FILTER_SELECTOR)
  const gallery = chip?.closest(GALLERY_SELECTOR)
  const filter = chip?.dataset.mediaFilter as GalleryFilterId | undefined
  if (gallery && filter) applyFilter(gallery, filter)
}

/**
 * Installs one delegated listener for every media gallery, present or
 * swapped in later (lazy detail tabs inject galleries without scripts).
 *
 * @remarks
 * Idempotent: a second call replaces the first listener, so the component
 * script and the detail page can both call it.
 *
 * @returns A disposer that removes the listener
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
  disposeCurrent?.()
  document.addEventListener('click', onClick)
  const dispose = () => document.removeEventListener('click', onClick)
  disposeCurrent = dispose
  return dispose
}
