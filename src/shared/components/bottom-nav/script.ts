/**
 * Client controller for the mobile tab bar's hide-on-scroll.
 *
 * @module shared/components/bottom-nav/script
 * @remarks
 * Listens to the scroll of `#app` (the shell's scroll container) and writes
 * `data-hidden` on the bar plus `data-bottom-nav` on `<html>`, which the
 * stylesheet reads to lower the player's mobile bar and the FAB with it. A
 * hidden bar is `inert` so its links cannot take focus.
 */
import { type BottomNavState, stepBottomNav } from './state'

export interface BottomNavControls {
  destroy: () => void
}

/**
 * Wires the bar currently in the DOM.
 *
 * @returns Controls to dispose the listener, or `undefined` when the bar or
 * the `#app` container is missing
 *
 * @example
 * ```typescript
 * let controls = initBottomNav()
 * document.addEventListener('astro:page-load', () => {
 *   controls?.destroy()
 *   controls = initBottomNav()
 * })
 * ```
 */
export const initBottomNav = (): BottomNavControls | undefined => {
  const nav = document.querySelector('[data-bottom-nav]')
  const app = document.getElementById('app')
  if (!(nav instanceof HTMLElement) || !(app instanceof HTMLElement)) {
    return undefined
  }
  const root = document.documentElement
  let state: BottomNavState = { hidden: false, anchor: app.scrollTop }
  let frame = 0
  let isScheduled = false

  const render = () => {
    nav.dataset.hidden = String(state.hidden)
    nav.inert = state.hidden
    root.dataset.bottomNav = state.hidden ? 'hidden' : 'shown'
  }

  const update = () => {
    isScheduled = false
    const next = stepBottomNav(state, app.scrollTop)
    const changed = next.hidden !== state.hidden
    state = next
    if (changed) render()
  }

  const onScroll = () => {
    if (isScheduled) return
    isScheduled = true
    frame = requestAnimationFrame(update)
  }

  app.addEventListener('scroll', onScroll, { passive: true })
  render()

  return {
    destroy: () => {
      app.removeEventListener('scroll', onScroll)
      if (isScheduled) cancelAnimationFrame(frame)
      delete root.dataset.bottomNav
    },
  }
}
