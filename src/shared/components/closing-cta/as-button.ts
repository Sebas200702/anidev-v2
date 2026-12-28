/**
 * Turns a link of a closing CTA into a button once its script runs: without
 * scripts it stays a link that leads somewhere.
 *
 * @module shared/components/closing-cta/as-button
 */

/** Gives `link` the button role and the Space key; the click stays the caller's. */
export const asButton = (link: HTMLElement): void => {
  link.setAttribute('role', 'button')
  link.addEventListener('keydown', (event) => {
    if (event.key !== ' ') return
    event.preventDefault()
    link.click()
  })
}
