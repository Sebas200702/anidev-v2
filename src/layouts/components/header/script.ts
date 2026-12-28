/**
 * Client controller for the header's full/condensed states.
 *
 * @module layouts/components/header/script
 * @remarks
 * Listens to the scroll of `#app` (the shell's scroll container, not
 * `window`) and writes `data-state` on `[data-header]`; every visual change
 * is CSS keyed on that attribute.
 */
import { getNextHeaderState, type HeaderState } from './state'

export interface HeaderControls {
  destroy: () => void
}

/**
 * Wires the header currently in the DOM.
 *
 * @returns Controls to dispose the listener, or `undefined` when the header
 * or the `#app` container is missing
 *
 * @example
 * ```typescript
 * let controls = initHeader()
 * document.addEventListener('astro:page-load', () => {
 *   controls?.destroy()
 *   controls = initHeader()
 * })
 * ```
 */
export const initHeader = (): HeaderControls | undefined => {
  const header = document.querySelector('[data-header]')
  const app = document.getElementById('app')
  if (!(header instanceof HTMLElement) || !(app instanceof HTMLElement)) {
    return undefined
  }
  let frame = 0
  let isScheduled = false

  const apply = (state: HeaderState) => {
    if (header.dataset.state === state) return
    header.dataset.state = state
  }

  const update = () => {
    isScheduled = false
    apply(
      getNextHeaderState({
        state: header.dataset.state === 'condensed' ? 'condensed' : 'full',
        scrollTop: app.scrollTop,
        scrollRange: app.scrollHeight - app.clientHeight,
      })
    )
  }

  const onScroll = () => {
    if (isScheduled) return
    isScheduled = true
    frame = requestAnimationFrame(update)
  }

  app.addEventListener('scroll', onScroll, { passive: true })
  update()

  return {
    destroy: () => {
      app.removeEventListener('scroll', onScroll)
      if (isScheduled) cancelAnimationFrame(frame)
    },
  }
}
