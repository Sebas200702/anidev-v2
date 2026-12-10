/**
 * Client behaviour of the shared {@link Modal}.
 *
 * @module shared/components/modal/script
 */
import { getModalAction, MODAL_SELECTOR } from './actions'

const SCROLL_LOCK = 'overflow-hidden'

/** Opens `dialog` as a modal and locks the page scroll behind it. */
export const openModal = (dialog: HTMLDialogElement): void => {
  if (dialog.open) return
  dialog.showModal()
  document.documentElement.classList.add(SCROLL_LOCK)
}

/** Unlocks the page once no modal is left open. */
const onClose = (event: Event) => {
  if (
    !(event.target instanceof Element) ||
    !event.target.matches(MODAL_SELECTOR)
  )
    return
  if (!document.querySelector(`${MODAL_SELECTOR}[open]`))
    document.documentElement.classList.remove(SCROLL_LOCK)
}

const onClick = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return
  const action = getModalAction(event.target)
  if (!action) return
  if (action.type === 'open') {
    const dialog = document.getElementById(action.id)
    if (dialog instanceof HTMLDialogElement) openModal(dialog)
    return
  }
  if (action.dialog instanceof HTMLDialogElement) action.dialog.close()
}

/** A page swap must not leave a modal (and its inert page) behind. */
const closeAll = () => {
  for (const dialog of document.querySelectorAll<HTMLDialogElement>(
    MODAL_SELECTOR
  )) {
    if (dialog.open) dialog.close()
  }
}

let isListening = false

/** Registers the document listeners once (the module survives swaps). */
export const initModals = (): void => {
  if (isListening) return
  isListening = true
  document.addEventListener('click', onClick)
  document.addEventListener('astro:before-swap', closeAll)
  // `close` does not bubble: listen in the capture phase.
  document.addEventListener('close', onClose, true)
}
