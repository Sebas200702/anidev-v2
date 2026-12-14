/**
 * Client behaviour of the {@link AnimeWatchOrderLink} hero shortcut.
 *
 * @module domains/anime/components/anime-watch-order/script
 * @remarks
 * The page scrolls inside `#app`, not the window, and the client router
 * swallows same-page hash links, so a bare `#watch-order` never moves. This
 * scrolls the section into view (smoothly unless the user prefers reduced
 * motion) and moves focus to its heading, so keyboard and screen-reader
 * users land on the list too. Without JavaScript the link stays a plain
 * anchor.
 */

const LINK = '[data-watch-order-link]'

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const onClick = (event: MouseEvent) => {
  const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
    LINK
  )
  if (!link) return
  const target = document.getElementById(link.hash.slice(1))
  if (!target) return
  event.preventDefault()
  target.scrollIntoView({
    block: 'start',
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  })
  const heading = target.querySelector<HTMLElement>('h2') ?? target
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
}

/**
 * Binds the shortcut with one delegated listener.
 *
 * @returns Disposer (call before re-binding on `astro:page-load`)
 */
export const initWatchOrderLink = (): (() => void) => {
  document.addEventListener('click', onClick)
  return () => document.removeEventListener('click', onClick)
}
