/**
 * First-load start of the navigation progress bar.
 *
 * @module shared/components/navigation-progress/first-load
 * @remarks
 * View Transitions drive the bar for client navigations; the very first
 * load has none, so {@link NavigationProgress} inlines
 * {@link FIRST_LOAD_SCRIPT} right after the bar. Running during parsing
 * (before the first paint), it starts the fill and sets
 * `<html data-navigating>`, which dims `<main>` like a navigation does.
 * `<main>` is not made `inert`: the page stays usable while it loads.
 * `script.ts` completes the bar and lifts the dim on the window `load`
 * (Astro's first `astro:page-load`). Without JavaScript nothing dims.
 */

/**
 * Starts the bar and dims the page unless the document already loaded
 * (an inline script re-run by a client navigation).
 *
 * @remarks Self-contained on purpose: it is serialized into an inline
 * `<script>`, so it may not use imports or outer variables. Its selector
 * is `NAVIGATION_PROGRESS_SELECTOR`.
 */
export function startFirstLoad(): void {
  if (document.readyState === 'complete') return
  document.documentElement.dataset.navigating = ''
  const bar = document.querySelector<HTMLElement>('[data-navigation-progress]')
  if (!bar) return
  bar.dataset.active = 'false'
  bar.getBoundingClientRect() // forces a reflow so the next write animates
  bar.dataset.active = 'true'
}

/** {@link startFirstLoad} as inline script source. */
export const FIRST_LOAD_SCRIPT = `(${startFirstLoad.toString()})()`
