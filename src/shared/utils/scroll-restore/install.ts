/**
 * Saves and restores the `#app` scroll position around `ClientRouter` swaps.
 *
 * @module shared/utils/scroll-restore/install
 * @remarks
 * The app scrolls inside `div#app`, not the window, so Astro's own scroll
 * restoration (window only) never applies. `#app` is replaced on every swap:
 * its position is saved on `astro:before-swap` under the entry being left, and
 * restored on `astro:after-swap` (before paint, so no flicker) only for a
 * `traverse` (Back/Forward). New navigations start at the top.
 *
 * @see https://docs.astro.build/en/reference/modules/astro-transitions/
 */
import { entryKey, readScroll, saveScroll, type ScrollStorage } from './store'

const currentKey = () => entryKey({ state: history.state, url: location })

const getScroller = () => document.getElementById('app')

/** Wires the save/restore listeners once for the document lifetime. */
export const installScrollRestore = (
  storage: ScrollStorage = sessionStorage
): void => {
  let key = currentKey()
  let isTraverse = false
  let wanted: number | null = null

  document.addEventListener('astro:before-swap', (event) => {
    const top = getScroller()?.scrollTop
    if (top !== undefined) saveScroll(storage, key, top)
    isTraverse =
      (event as Event & { navigationType?: string }).navigationType ===
      'traverse'
  })

  document.addEventListener('astro:after-swap', () => {
    // The history entry is already the destination's here.
    key = currentKey()
    wanted = isTraverse ? readScroll(storage, key) : null
    const scroller = getScroller()
    if (scroller && wanted !== null) scroller.scrollTop = wanted
  })

  // Content that grew after the swap may have clamped the first attempt:
  // retry once if the scroller is still short of the target.
  document.addEventListener('astro:page-load', () => {
    key = currentKey()
    const scroller = getScroller()
    if (scroller && wanted !== null && scroller.scrollTop < wanted - 1)
      scroller.scrollTop = wanted
    wanted = null
  })
}
