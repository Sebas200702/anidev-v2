/**
 * What the list does with events: hover and focus pause the timers, and nothing
 * reaches the player or dialog the toaster may sit inside.
 *
 * @module shared/components/toaster/hold
 */
import { rememberOrigin } from './focus'
import type { ToastStore } from './store'

const bound = new WeakSet<HTMLElement>()

export const bindHold = (list: HTMLElement, store: ToastStore) => {
  if (bound.has(list)) return
  bound.add(list)
  for (const type of ['click', 'dblclick', 'pointerdown', 'keydown']) {
    list.addEventListener(type, (event) => event.stopPropagation())
  }
  list.addEventListener('pointerenter', () => store.pause('hover'))
  list.addEventListener('pointerleave', () => store.resume('hover'))
  list.addEventListener('focusin', (event) => {
    rememberOrigin(list, event.relatedTarget as Node | null)
    store.pause('focus')
  })
  list.addEventListener('focusout', (event) => {
    if (list.contains(event.relatedTarget as Node | null)) return
    store.resume('focus')
  })
}

/** A removed element sends no leave event: check what is still held. */
export const releaseHolds = (list: HTMLElement, store: ToastStore) => {
  if (!list.matches(':hover')) store.resume('hover')
  if (!list.contains(document.activeElement)) store.resume('focus')
}
