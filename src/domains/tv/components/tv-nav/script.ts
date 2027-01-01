/**
 * The "Full screen" button of the TV navigation.
 *
 * @module domains/tv/components/tv-nav/script
 * @remarks
 * TV browsers keep their address bar on screen. The whole document goes full
 * screen, so it stays that way from page to page. The button hides while it
 * is on and where the browser does not offer it.
 */

const BUTTON = 'button[data-tv-fullscreen]'

const sync = (): void => {
  const button = document.querySelector<HTMLElement>(BUTTON)
  if (button)
    button.hidden =
      !document.fullscreenEnabled || document.fullscreenElement !== null
}

/** Binds the button once; later pages only refresh it. */
export const bindFullscreen = (): void => {
  const root = document.documentElement
  if (root.dataset.tvNavBound !== undefined) return
  root.dataset.tvNavBound = ''
  document.addEventListener('click', (event) => {
    const target = event.target as Element | null
    if (!target?.closest(BUTTON)) return
    document.documentElement.requestFullscreen().catch(() => undefined)
  })
  document.addEventListener('fullscreenchange', sync)
  document.addEventListener('astro:page-load', sync)
  sync()
}
