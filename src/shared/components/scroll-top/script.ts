/**
 * Client controller for the scroll-top button.
 *
 * @module shared/components/scroll-top/script
 * @remarks
 * Listens to the scroll of `#app` (the shell's scroll container, not
 * `window`), toggles the button's visibility and publishes the reading
 * progress as `--scroll-progress` for its rail. A hidden button is `inert`.
 * Smooth scrolling honors `prefers-reduced-motion`.
 */
import { getScrollTopState } from './state'
import { isMotionReduced } from '@utils/reduced-motion'

export interface ScrollTopControls {
  destroy: () => void
}

/**
 * Wires the button currently in the DOM.
 *
 * @returns Controls to dispose listeners, or `undefined` when the button or
 * the `#app` container is missing
 *
 * @example
 * ```typescript
 * let controls = initScrollTop()
 * document.addEventListener('astro:page-load', () => {
 *   controls?.destroy()
 *   controls = initScrollTop()
 * })
 * ```
 */
export const initScrollTop = (): ScrollTopControls | undefined => {
  const button = document.querySelector('[data-scroll-top]')
  const app = document.getElementById('app')
  if (!(button instanceof HTMLElement) || !(app instanceof HTMLElement)) {
    return undefined
  }
  const reduceMotion = isMotionReduced()
  let frame = 0
  let isScheduled = false

  const update = () => {
    isScheduled = false
    const { visible, progress } = getScrollTopState(app)
    button.dataset.visible = String(visible)
    button.inert = !visible
    button.style.setProperty(
      '--scroll-progress',
      `${Math.round(progress * 100)}%`
    )
  }

  const onScroll = () => {
    if (isScheduled) return
    isScheduled = true
    frame = requestAnimationFrame(update)
  }

  const onClick = () =>
    app.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })

  app.addEventListener('scroll', onScroll, { passive: true })
  button.addEventListener('click', onClick)
  update()

  return {
    destroy: () => {
      app.removeEventListener('scroll', onScroll)
      button.removeEventListener('click', onClick)
      if (isScheduled) cancelAnimationFrame(frame)
    },
  }
}
