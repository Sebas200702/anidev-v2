/**
 * Draws the toast queue into the shell's container.
 *
 * @module shared/components/toaster/script
 */
import { announceToasts } from './announce'
import { holdFocus } from './focus'
import { bindHold, releaseHolds } from './hold'
import { toastStore } from './instance'
import { dockToaster, placeToaster, type ToasterParts } from './layer'
import { renderToasts, restartCountdowns } from './render'
import { createWatcher, SETTLE_MS } from './watch'

let parts: ToasterParts | undefined
let isBound = false

/** The host may sit inside a modal, so the parts are kept per root. */
const getParts = () => {
  const root = document.querySelector<HTMLElement>('[data-toaster]')
  if (!root || parts?.root === root) return parts
  const host = root.querySelector<HTMLElement>('[data-toaster-host]')
  const list = root.querySelector<HTMLElement>('[data-toaster-list]')
  if (host && list) parts = { root, host, list }
  return parts
}

let isDrawing = false
let isStale = false

/**
 * Removing a focused card fires `focusout` right there, which changes the
 * queue in the middle of a draw: that change is drawn afterwards.
 */
const sync = (shouldRaise = false) => {
  if (isDrawing) {
    isStale = true
    return
  }
  isDrawing = true
  try {
    draw(shouldRaise)
    while (isStale) {
      isStale = false
      draw(false)
    }
  } finally {
    isDrawing = false
    isStale = false
  }
}

const draw = (shouldRaise: boolean) => {
  const current = getParts()
  if (!current) return
  const { root, host, list } = current
  bindHold(list, toastStore)
  const moveFocus = holdFocus(list)
  const removed = renderToasts(root, list, toastStore)
  list.toggleAttribute('data-paused', toastStore.isPaused())
  const isEmpty = toastStore.items().length === 0
  if (dockToaster(current, isEmpty, shouldRaise)) {
    restartCountdowns(list, toastStore)
  }
  moveFocus()
  announceToasts(host, toastStore.items())
  watch(current, !isEmpty)
  if (removed) releaseHolds(list, toastStore)
}

const place = () => {
  if (parts && toastStore.items().length > 0) placeToaster(parts)
}

const watch = createWatcher(() => sync(), place)

const bind = () => {
  isBound = true
  toastStore.subscribe(() => sync())
  // Each of these can put something above the toaster in the top layer.
  document.addEventListener('fullscreenchange', () => sync(true))
  document.addEventListener('astro:after-swap', () => sync(true))
  // A dialog of the old page must not take the toaster away with it.
  document.addEventListener('astro:before-swap', () => {
    parts?.root.append(parts.host)
  })
  window.addEventListener('resize', place)
  // The mini player was dragged or resized.
  document.addEventListener('pointerup', () => setTimeout(place, SETTLE_MS))
}

/** Safe to call any number of times, before or after the page is ready. */
export const mountToaster = (): void => {
  if (typeof document === 'undefined') return
  if (!isBound) bind()
  sync()
}
