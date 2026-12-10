/**
 * Public exports for the shared modal.
 *
 * @module shared/components/modal
 */
export { default as Modal } from './modal.astro'
export { getModalAction, isBackdropClick, MODAL_SELECTOR } from './actions'
export { openModal } from './script'
export type { ModalPlacement, ModalProps } from './types'
