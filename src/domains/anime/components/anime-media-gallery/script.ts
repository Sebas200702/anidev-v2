/**
 * Client filter and trailer launch for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/script
 * @remarks
 * The server renders every tile; a type chip hides the ones that do not
 * match. State lives on the gallery element (`data-filter`), so a re-rendered
 * gallery starts fresh.
 */
import { playTrailer } from '@player/commands'
import type { GalleryFilterId } from './types'

const GALLERY_SELECTOR = '[data-media-gallery]'
const FILTER_SELECTOR = '[data-media-filter]'
const TILE_SELECTOR = '[data-media-kind]'
const TRAILER_SELECTOR = '[data-trailer-launch]'

const applyFilter = (gallery: HTMLElement, filter: GalleryFilterId) => {
  gallery.dataset.filter = filter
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
  const gallery = event.target.closest<HTMLElement>(GALLERY_SELECTOR)
  if (!gallery) return
  const launcher = event.target.closest<HTMLElement>(TRAILER_SELECTOR)
  if (launcher) {
    playTrailer(
      {
        youtubeId: launcher.dataset.trailerLaunch ?? '',
        title: launcher.dataset.trailerTitle,
        subtitle: launcher.dataset.trailerSubtitle,
        artworkUrl: launcher.dataset.trailerCover,
      },
      { isEnqueue: event.shiftKey }
    )
    return
  }
  const chip = event.target.closest<HTMLElement>(FILTER_SELECTOR)
  const filter = chip?.dataset.mediaFilter as GalleryFilterId | undefined
  if (filter) applyFilter(gallery, filter)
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
