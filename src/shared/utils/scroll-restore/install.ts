/**
 * Saves and restores the `#app` scroll position around `ClientRouter` swaps.
 *
 * @module shared/utils/scroll-restore/install
 * @remarks
 * The app scrolls inside `div#app`, not the window, so Astro's own scroll
 * restoration (window only) never applies. `#app` is replaced on every swap:
 * its position is saved on `astro:before-swap` under the entry being left, and
 * restored on `astro:after-swap` (before paint, so no flicker): for a
 * `traverse` (Back/Forward) the entry's position, for a tab link the position
 * its page was left at, for a filter of the page on screen the position it
 * already had (see `./tabs`). Other navigations, hash links and a tap on the
 * tab already shown start at the top.
 *
 * @see https://docs.astro.build/en/reference/modules/astro-transitions/
 */
import type { TransitionBeforeSwapEvent } from 'astro:transitions/client'
import { entryKey, readScroll, saveScroll, type ScrollStorage } from './store'
import { isFilterLink, isTabLink, jumpTo, tabKey } from './tabs'

const currentKey = () => entryKey({ state: history.state, url: location })

const getScroller = () => document.getElementById('app')

let key = ''
let tab = ''

/** Names the entry on screen; call after a URL change without the router. */
export const enterScrollEntry = (): void => {
  key = currentKey()
  tab = tabKey(location)
}

/** Saves the entry on screen before it is left. */
export const leaveScrollEntry = (
  storage: ScrollStorage = sessionStorage
): void => {
  const top = getScroller()?.scrollTop
  if (top === undefined) return
  saveScroll(storage, key, top)
  saveScroll(storage, tab, top)
}

/** Wires the save/restore listeners once for the document lifetime. */
export const installScrollRestore = (
  storage: ScrollStorage = sessionStorage
): void => {
  let pending: 'traverse' | 'tab' | null = null
  let held: number | null = null
  let wanted: number | null = null
  enterScrollEntry()

  document.addEventListener('astro:before-swap', (event) => {
    const { navigationType, sourceElement, to } =
      event as TransitionBeforeSwapEvent
    leaveScrollEntry(storage)
    const isReturn = isTabLink(sourceElement) && !to.hash && tabKey(to) !== tab
    if (navigationType === 'traverse') pending = 'traverse'
    else pending = isReturn ? 'tab' : null
    held =
      navigationType !== 'traverse' && isFilterLink(to, sourceElement)
        ? (getScroller()?.scrollTop ?? null)
        : null
  })

  document.addEventListener('astro:after-swap', () => {
    // The history entry is already the destination's here.
    enterScrollEntry()
    wanted =
      held ?? (pending && readScroll(storage, pending === 'tab' ? tab : key))
    if (wanted !== null) jumpTo(wanted)
  })

  // Content that grew after the swap may have clamped the first attempt:
  // retry once if the scroller is still short of the target.
  document.addEventListener('astro:page-load', () => {
    enterScrollEntry()
    const scroller = getScroller()
    if (scroller && wanted !== null && scroller.scrollTop < wanted - 1)
      jumpTo(wanted)
    wanted = null
  })
}
