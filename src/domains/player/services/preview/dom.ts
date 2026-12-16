/**
 * Page lifecycle of the preview slot.
 *
 * @module domains/player/services/preview/dom
 * @remarks
 * Previews start only from a preview button's click (`PreviewButton`); this
 * wiring only ends one when the page is swapped, since the slot outlives the
 * page (the shell persists) while its button does not.
 */
import { previewSlot } from './service'

let dispose: (() => void) | undefined

/**
 * Installs the listener once (a second call replaces the first).
 *
 * @returns Removes the listener
 */
export const initPreviewLifecycle = (): (() => void) => {
  dispose?.()
  const onLeavePage = () => previewSlot.stop()
  document.addEventListener('astro:before-swap', onLeavePage)
  dispose = () => document.removeEventListener('astro:before-swap', onLeavePage)
  return dispose
}
