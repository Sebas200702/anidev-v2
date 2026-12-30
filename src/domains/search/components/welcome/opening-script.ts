/**
 * The opening carousel: the reader changes the work, nothing moves alone.
 *
 * @module domains/search/components/welcome/opening-script
 * @remarks
 * The server draws the first slide visible and the controls hidden, so the
 * page reads without JavaScript.
 */

import { clientText } from '@shared/i18n/translate/client'

/** Horizontal travel that counts as a swipe, in pixels. */
const SWIPE = 48

/**
 * @param root - The `[data-welcome-opening]` section
 * @param titles - Title of each slide, in order
 */
export const initWelcomeOpening = (root: HTMLElement, titles: string[]) => {
  const count = titles.length
  const rail = root.querySelector<HTMLElement>('[data-rail]')
  if (!rail || count < 2) return
  let current = 0
  let from: number | null = null

  const show = (index: number) => {
    current = (index + count) % count
    for (const slide of root.querySelectorAll<HTMLElement>('[data-slide]')) {
      slide.hidden = Number(slide.dataset.slide) !== current
    }
    for (const dot of root.querySelectorAll<HTMLElement>('[data-go]')) {
      if (Number(dot.dataset.go) === current) {
        dot.setAttribute('aria-current', 'true')
      } else dot.removeAttribute('aria-current')
    }
    const next = root.querySelector('[data-next]')
    if (next) next.textContent = titles[(current + 1) % count]
  }

  const move = (index: number) => {
    show(index)
    const announce = root.querySelector('[data-announce]')
    if (announce) {
      announce.textContent = `${clientText('{index} of {total}', {
        index: current + 1,
        total: count,
      })}: ${titles[current]}`
    }
  }

  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>(
      '[data-step], [data-go]'
    )
    if (!button) return
    const { step, go } = button.dataset
    move(go === undefined ? current + Number(step) : Number(go))
  })
  root.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') move(current + 1)
    else if (event.key === 'ArrowLeft') move(current - 1)
    else return
    event.preventDefault()
  })
  root.addEventListener('pointerdown', (event) => {
    from = event.clientX
  })
  root.addEventListener('pointerup', (event) => {
    if (from === null) return
    const travel = event.clientX - from
    from = null
    if (Math.abs(travel) >= SWIPE) move(current + (travel < 0 ? 1 : -1))
  })

  rail.hidden = false
  show(0)
}
