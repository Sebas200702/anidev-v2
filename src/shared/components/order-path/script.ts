/**
 * Brings the current title of every order path into view.
 *
 * @module shared/components/order-path/script
 * @remarks
 * Two earlier titles stay on screen, so where the reader came from shows.
 */

/** Titles kept visible before the current one. */
const LEADING_STEPS = 2

export const showCurrentStep = (root: ParentNode = document): void => {
  for (const track of root.querySelectorAll<HTMLElement>(
    '[data-order-path] [data-rail-track]'
  )) {
    const current = track.querySelector<HTMLElement>('[data-current]')
    if (!current) continue
    track.scrollLeft = current.offsetWidth * Math.max(0, indexOf(current))
  }
}

const indexOf = (step: HTMLElement): number =>
  [...(step.parentElement?.children ?? [])].indexOf(step) - LEADING_STEPS
