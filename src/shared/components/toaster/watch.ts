/**
 * While toasts are up, follows what can cover them: a modal that opens or
 * closes, a dialog removed with the toaster inside, the mini player.
 *
 * @module shared/components/toaster/watch
 */
import type { ToasterParts } from './layer'

/** Time for the mini player to settle in its corner. */
export const SETTLE_MS = 300

const hasMini = () => document.querySelector('[data-mini-player]') !== null

export const createWatcher = (
  onLayer: () => void,
  onMini: () => void
): ((parts: ToasterParts, isActive: boolean) => void) => {
  let current: ToasterParts | undefined
  let observer: MutationObserver | undefined
  let mini = false

  const onChange = (records: MutationRecord[]) => {
    const toggled = records.some(
      (record) =>
        record.type === 'attributes' &&
        record.target instanceof HTMLDialogElement
    )
    if (toggled || !current?.host.isConnected) onLayer()
    if (mini === hasMini()) return
    mini = !mini
    setTimeout(onMini, SETTLE_MS)
  }

  return (parts, isActive) => {
    current = parts
    if (!isActive) {
      observer?.disconnect()
      observer = undefined
      return
    }
    if (observer) return
    mini = hasMini()
    observer = new MutationObserver(onChange)
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    })
  }
}
