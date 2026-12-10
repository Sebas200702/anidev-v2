/**
 * Drives a {@link LoadingBar} without re-rendering it.
 *
 * @module shared/components/loading-bar/control
 */

/**
 * `loading` → restarts the fill from zero (unless already running);
 * done → completes and fades a running bar, leaves an idle one alone.
 */
export const setLoadingBar = (bar: HTMLElement, loading: boolean): void => {
  if (loading) {
    if (bar.dataset.active === 'true') return
    bar.dataset.active = 'false'
    void bar.offsetWidth // reflow, so the fill transition starts over
    bar.dataset.active = 'true'
    return
  }
  bar.dataset.active = bar.dataset.active === 'true' ? 'done' : 'false'
}
