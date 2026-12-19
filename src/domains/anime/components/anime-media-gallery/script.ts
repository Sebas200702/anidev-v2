/**
 * Trailer launcher for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/script
 * @remarks
 * Category filtering is pure CSS (`:has()` + radio inputs in the template).
 * This script handles only `[data-trailer-launch]` clicks so trailer tiles
 * play in the persistent player.
 */
import { playTrailer } from '@player/commands'

const TRAILER_SELECTOR = '[data-trailer-launch]'

let disposeCurrent: (() => void) | undefined

const onClick = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return
  const launcher = event.target.closest<HTMLElement>(TRAILER_SELECTOR)
  if (!launcher) return
  playTrailer(
    {
      youtubeId: launcher.dataset.trailerLaunch ?? '',
      title: launcher.dataset.trailerTitle,
      subtitle: launcher.dataset.trailerSubtitle,
      artworkUrl: launcher.dataset.trailerCover,
    },
    { isEnqueue: event.shiftKey }
  )
}

/**
 * Installs one delegated listener for trailer tiles in any media gallery,
 * present or swapped in later (lazy detail tabs inject galleries without scripts).
 *
 * @remarks
 * Idempotent: a second call replaces the first listener, so the component
 * script and the detail page can both call it.
 *
 * @returns A disposer that removes the listener
 */
export const initMediaGallery = (): (() => void) => {
  disposeCurrent?.()
  document.addEventListener('click', onClick)
  const dispose = () => document.removeEventListener('click', onClick)
  disposeCurrent = dispose
  return dispose
}
