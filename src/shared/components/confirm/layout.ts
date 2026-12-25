/**
 * Puts the open dialog in its place: a sheet on phones, next to a visible
 * anchor, else centered.
 *
 * @module shared/components/confirm/layout
 */
import { placeConfirm } from './placement'

const PHONE = '(max-width: 767px)'
/** Half the caret square. */
const CARET_HALF = 7

const visibleRect = (anchor?: HTMLElement | null) => {
  if (!anchor?.isConnected) return
  const rect = anchor.getBoundingClientRect()
  const isSized = rect.width > 0 && rect.height > 0
  const isOnScreen =
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth
  return isSized && isOnScreen ? rect : undefined
}

export const layoutConfirm = (
  dialog: HTMLDialogElement,
  anchor?: HTMLElement | null
) => {
  const caret = dialog.querySelector<HTMLElement>('[data-confirm-caret]')
  dialog.style.left = ''
  dialog.style.top = ''
  delete dialog.dataset.side
  if (window.matchMedia(PHONE).matches) {
    dialog.dataset.layout = 'sheet'
    return
  }
  const rect = visibleRect(anchor)
  // The size is read with the anchored styles on.
  dialog.dataset.layout = 'anchored'
  const place =
    rect &&
    placeConfirm(
      rect,
      { width: dialog.offsetWidth, height: dialog.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight }
    )
  if (!place) {
    dialog.dataset.layout = 'center'
    return
  }
  dialog.dataset.side = place.side
  dialog.style.left = `${place.left}px`
  dialog.style.top = `${place.top}px`
  if (caret) caret.style.left = `${place.caretLeft - CARET_HALF}px`
}
