/**
 * Sliding underline for the detail-page tab bar.
 *
 * @module domains/anime/components/anime-section-nav/indicator
 * @remarks
 * Without JS each tab draws its own bottom border. With JS the bar gets
 * `data-indicator`, which hides those borders and shows one shared bar that
 * follows the active tab through `--tab-x` / `--tab-w`. The first placement
 * is `static` so the bar does not slide in from the left on load; the next
 * frame switches to `animated`. A `ResizeObserver` keeps it aligned when
 * fonts load or the viewport changes. Reduced motion is handled in CSS.
 */

/** Moves the bar under the active tab; a no-op when none is active. */
const place = (list: HTMLElement, bar: HTMLElement) => {
  const active = list.querySelector<HTMLElement>('[aria-current="page"]')
  if (!active) return
  bar.style.setProperty('--tab-x', `${active.offsetLeft}px`)
  bar.style.setProperty('--tab-w', `${active.offsetWidth}px`)
}

/**
 * Wires the sliding indicator of a tab bar.
 *
 * @param nav - The `[data-anime-tabs]` element
 * @returns `update` re-places the bar after the active tab changes;
 *   `dispose` stops observing size changes
 */
export const bindTabIndicator = (nav: HTMLElement) => {
  const list = nav.querySelector<HTMLElement>('ul')
  const bar = nav.querySelector<HTMLElement>('[data-anime-tab-indicator]')
  if (!list || !bar) return { update: () => {}, dispose: () => {} }

  const update = () => place(list, bar)
  update()
  nav.dataset.indicator = 'static'
  const frame = requestAnimationFrame(() => {
    nav.dataset.indicator = 'animated'
  })
  const observer = new ResizeObserver(update)
  // Link widths change when the display font loads; the list's may not.
  for (const link of list.querySelectorAll('[data-anime-tab]'))
    observer.observe(link)

  return {
    update,
    dispose: () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    },
  }
}
