/**
 * Keeps the list on screen equal to the queue, without moving what stays.
 *
 * @module shared/components/toaster/render
 */
import { createCountdownLine, createToast } from './item'
import type { ToastStore } from './store'

const shown = (list: HTMLElement) => [
  ...list.querySelectorAll<HTMLElement>('[data-toast-id]'),
]

/** @returns Whether an element left the list. */
export const renderToasts = (
  root: HTMLElement,
  list: HTMLElement,
  store: ToastStore
): boolean => {
  const nodes = new Map(shown(list).map((node) => [node.dataset.toastId, node]))
  let removed = false
  for (const entry of store.items()) {
    const node = nodes.get(entry.id)
    nodes.delete(entry.id)
    if (node?.dataset.revision === String(entry.revision)) continue
    const next = createToast(root, entry, store)
    if (node) {
      node.replaceWith(next)
      removed = true
    } else list.append(next)
  }
  for (const node of nodes.values()) {
    node.remove()
    removed = true
  }
  return removed
}

/** A re-shown popover restarts CSS animations; put the lines back in time. */
export const restartCountdowns = (list: HTMLElement, store: ToastStore) => {
  for (const node of shown(list)) {
    const entry = store.items().find((item) => item.id === node.dataset.toastId)
    const line = node.querySelector('[data-toast-countdown]')
    const left = entry && store.remaining(entry.id)
    if (entry && line && left !== undefined) {
      line.replaceWith(createCountdownLine(entry, left))
    }
  }
}
