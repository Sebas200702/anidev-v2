/**
 * What a click means for the shared {@link Modal}s.
 *
 * @module shared/components/modal/actions
 * @remarks
 * Pure, so the rule lives in one place: an element with
 * `data-modal-open="<id>"` opens that modal; a `[data-modal-close]` inside
 * one, or a press on its backdrop, closes it. A modal dialog's backdrop
 * click targets the `<dialog>` itself, because its content fills the box.
 */

/** Selector of every shared modal. */
export const MODAL_SELECTOR = 'dialog[data-modal]'

export type ModalAction =
  | { type: 'open'; id: string }
  | { type: 'close'; dialog: Element }
  | null

/** True when `target` is `dialog` itself — a press on its backdrop. */
export const isBackdropClick = (dialog: Element, target: EventTarget | null) =>
  target === dialog

/** The action a click on `target` asks for, if any. */
export const getModalAction = (target: Element): ModalAction => {
  const opener = target.closest('[data-modal-open]')
  const id = opener?.getAttribute('data-modal-open')
  if (id) return { type: 'open', id }
  const dialog = target.closest(MODAL_SELECTOR)
  if (!dialog) return null
  if (isBackdropClick(dialog, target) || target.closest('[data-modal-close]'))
    return { type: 'close', dialog }
  return null
}
