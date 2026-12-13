/**
 * Click-to-load facade of the detail-page trailer.
 *
 * @module domains/anime/components/anime-trailer/script
 * @remarks
 * One delegated `click` listener on `document`, bound at most once, so it also
 * serves trailers that arrive later inside a swapped tab panel.
 */

const TRAILER_SELECTOR = '[data-trailer]'
const PLAY_SELECTOR = '[data-trailer-play]'
const BOUND_FLAG = '__animeTrailerBound'

/** Replaces the facade's thumbnail and button with the YouTube iframe. */
const loadTrailer = (host: HTMLElement) => {
  const { embedUrl, title } = host.dataset
  if (!embedUrl) return
  const frame = document.createElement('iframe')
  frame.src = `${embedUrl}?autoplay=1&rel=0`
  frame.title = title ?? 'Trailer'
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
  frame.allowFullscreen = true
  frame.className = 'absolute inset-0 size-full border-0'
  host.replaceChildren(frame)
}

/** Binds the delegated click handler once per document. */
export const bindTrailerFacade = (): void => {
  const flags = window as unknown as Record<string, boolean | undefined>
  if (flags[BOUND_FLAG]) return
  flags[BOUND_FLAG] = true
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return
    if (!event.target.closest(PLAY_SELECTOR)) return
    const host = event.target.closest<HTMLElement>(TRAILER_SELECTOR)
    if (host) loadTrailer(host)
  })
}
