/**
 * Client behaviour of the shared {@link Modal}.
 *
 * @module shared/components/modal/script
 * @remarks
 * Page scroll-lock while a modal is open lives in CSS (`html:has(dialog[data-modal][open])`).
 */
import { getModalAction, MODAL_SELECTOR } from './actions'

/** Opens `dialog` as a modal. */
export const openModal = (dialog: HTMLDialogElement): void => {
  if (dialog.open) return
  dialog.showModal()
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
}
