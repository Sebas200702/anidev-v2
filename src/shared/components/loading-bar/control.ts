/**
 * Drives a {@link LoadingBar} without re-rendering it.
 *
 * @module shared/components/loading-bar/control
 */

/** Reading `offsetWidth` forces a reflow, so the fill transition restarts. */
const forceReflow = (element: HTMLElement): number => element.offsetWidth

/**
 * Restarts the fill from zero, unless the bar is already running.
 *
 * @param bar - The rendered `LoadingBar` element
 * @example
 * startLoadingBar(loader) // `data-active="true"`
 */
export const startLoadingBar = (bar: HTMLElement): void => {
  if (bar.dataset.active === 'true') return
  bar.dataset.active = 'false'
  forceReflow(bar)
  bar.dataset.active = 'true'
}

/**
 * Completes and fades a running bar; leaves an idle or finishing one alone.
 *
 * @remarks A second finish (the first page load ends with both
 * `astro:page-load` and `pageshow`) must not cut the fade-out short.
 * @param bar - The rendered `LoadingBar` element
 * @example
 * finishLoadingBar(loader) // `data-active="done"` when it was running
 */
export const finishLoadingBar = (bar: HTMLElement): void => {
  const { active } = bar.dataset
  bar.dataset.active = active === 'true' || active === 'done' ? 'done' : 'false'
}
