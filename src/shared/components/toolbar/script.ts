/**
 * Client controller for the toolbar.
 *
 * @module shared/components/toolbar/script
 * @remarks
 * Vanilla replacement for the former React island: toggles the action stack,
 * closes on outside press or `Escape`, and scrolls the shell container to top. No
 * framework ships for this — markup renders server-side in
 * `toolbar.astro`.
 */

import { OPEN_PREFS_EVENT } from '@player/services/prefs-panel/constants'
import { TOOLBAR_PLAY_EVENT } from './events'

export interface ToolbarControls {
  destroy: () => void
}

/**
 * Wires the toolbar currently in the DOM.
 *
 * @returns Controls to dispose listeners, or `undefined` when no toolbar is
 * mounted on the page
 *
 * @remarks
 * Call {@link ToolbarControls.destroy} before re-initialising (e.g. on
 * `astro:page-load`) so listeners of the previous page are released.
 * Smooth scrolling honors `prefers-reduced-motion`.
 *
 * @example
 * ```typescript
 * let controls = initToolbar()
 * document.addEventListener('astro:page-load', () => {
 *   controls?.destroy()
 *   controls = initToolbar()
 * })
 * ```
 */
export const initToolbar = (): ToolbarControls | undefined => {
  const root = document.querySelector('[data-toolbar]')
  if (!(root instanceof HTMLElement)) return undefined
  const toggle = root.querySelector('[data-toolbar-toggle]')
  const actions = root.querySelector('[data-toolbar-actions]')
  const top = root.querySelector('[data-toolbar-top]')
  const prefs = root.querySelector('[data-toolbar-prefs]')
  const play = root.querySelector('[data-toolbar-play]')
  const iconOpen = root.querySelector('[data-toolbar-icon-open]')
  const iconClose = root.querySelector('[data-toolbar-icon-close]')
  if (
    !(toggle instanceof HTMLButtonElement) ||
    !(actions instanceof HTMLElement) ||
    !(top instanceof HTMLButtonElement)
  ) {
    return undefined
  }

  let open = false
  const reduceMotion = globalThis.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches

  const render = () => {
    actions.classList.toggle('hidden', !open)
    actions.classList.toggle('flex', open)
    toggle.setAttribute('aria-expanded', String(open))
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
    toggle.title = open ? 'Close menu' : 'Open menu'
    toggle.classList.toggle('button-ghost', open)
    toggle.classList.toggle('button-primary', !open)
    iconOpen?.classList.toggle('hidden', open)
    iconClose?.classList.toggle('hidden', !open)
  }

  const onToggle = () => {
    open = !open
    render()
  }

  const onOutside = (event: MouseEvent) => {
    if (open && !root.contains(event.target as Node)) {
      open = false
      render()
    }
  }

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !open) return
    open = false
    render()
    toggle.focus()
  }

  const onPrefs = () => {
    open = false
    render()
    globalThis.dispatchEvent(new CustomEvent(OPEN_PREFS_EVENT))
  }

  const onPlay = () =>
    globalThis.dispatchEvent(new CustomEvent(TOOLBAR_PLAY_EVENT))

  const onTop = () => {
    const app = document.getElementById('app')
    const target = app ?? globalThis
    target.scrollTo({
      top: 0,
      behavior: reduceMotion ? 'auto' : 'smooth',
    })
  }

  toggle.addEventListener('click', onToggle)
  document.addEventListener('mousedown', onOutside)
  document.addEventListener('keydown', onKeydown)
  top.addEventListener('click', onTop)
  prefs?.addEventListener('click', onPrefs)
  play?.addEventListener('click', onPlay)
  render()

  return {
    destroy: () => {
      toggle.removeEventListener('click', onToggle)
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onKeydown)
      top.removeEventListener('click', onTop)
      prefs?.removeEventListener('click', onPrefs)
      play?.removeEventListener('click', onPlay)
    },
  }
}
