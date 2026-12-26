/**
 * Reveals the continue bar of a button.
 *
 * @module shared/components/continue-bar/show
 */

/** Shows the bar inside `button` filled to `share` (0 to 1). */
export const showContinueBar = (button: Element, share: number): void => {
  const bar = button.querySelector<HTMLElement>('[data-continue-bar]')
  if (!bar) return
  const fill = bar.querySelector<HTMLElement>('[data-continue-fill]')
  const percent = Math.round(Math.min(1, Math.max(0, share)) * 100)
  if (fill) fill.style.width = `${percent}%`
  bar.hidden = false
}
