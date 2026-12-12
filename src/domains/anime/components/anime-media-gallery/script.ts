/**
 * Client filter and paged reveal for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/script
 * @remarks
 * The server renders every tile; tiles past page 1 carry `hidden` and
 * `data-media-page`. "All" reveals whole pages (their boundaries close the
 * bento rows); a type chip reveals its matching tiles `data-page-size` at a
 * time. State lives on the gallery element (`data-filter`,
 * `data-pages-shown`), so a re-rendered gallery starts fresh.
 */
import { playTrailer } from '@player/commands'
import type { GalleryFilterId } from './types'

const GALLERY_SELECTOR = '[data-media-gallery]'
const FILTER_SELECTOR = '[data-media-filter]'
const TILE_SELECTOR = '[data-media-kind]'
const MORE_SELECTOR = '[data-media-more]'
const REMAINING_SELECTOR = '[data-media-remaining]'
const TRAILER_SELECTOR = '[data-trailer-launch]'

const isTileShown = (
  tile: HTMLElement,
  filter: string,
  pagesShown: number,
  matchIndex: number,
  pageSize: number
) =>
  filter === 'all'
    ? Number(tile.dataset.mediaPage ?? 1) <= pagesShown
    : tile.dataset.mediaKind === filter && matchIndex < pagesShown * pageSize

const render = (gallery: HTMLElement) => {
  const filter = gallery.dataset.filter ?? 'all'
  const pagesShown = Number(gallery.dataset.pagesShown ?? 1)
  const pageSize = Number(gallery.dataset.pageSize ?? 24)
  gallery.querySelectorAll<HTMLElement>(FILTER_SELECTOR).forEach((chip) => {
    chip.setAttribute(
      'aria-pressed',
      String(chip.dataset.mediaFilter === filter)
    )
  })
  let matchIndex = 0
  let remaining = 0
  gallery.querySelectorAll<HTMLElement>(TILE_SELECTOR).forEach((tile) => {
    const isMatch = filter === 'all' || tile.dataset.mediaKind === filter
    tile.hidden = !isTileShown(tile, filter, pagesShown, matchIndex, pageSize)
    if (isMatch && tile.hidden) remaining += 1
    if (isMatch) matchIndex += 1
  })
  const more = gallery.querySelector<HTMLElement>(MORE_SELECTOR)
  const counter = gallery.querySelector(REMAINING_SELECTOR)
  if (more) more.hidden = remaining === 0
  if (counter) counter.textContent = `(${remaining})`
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
  if (filter) {
    gallery.dataset.filter = filter
    gallery.dataset.pagesShown = '1'
  } else if (event.target.closest(MORE_SELECTOR)) {
    gallery.dataset.pagesShown = String(
      Number(gallery.dataset.pagesShown ?? 1) + 1
    )
  } else return
  render(gallery)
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
