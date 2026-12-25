/**
 * Everything that answers an open question.
 *
 * @module shared/components/confirm/events
 */
import { confirmPart } from './fill'
import { layoutConfirm } from './layout'
import type { ConfirmOptions, ConfirmResult } from './types'

export const bindConfirm = (
  dialog: HTMLDialogElement,
  options: ConfirmOptions,
  finish: (result: ConfirmResult) => void,
  signal: AbortSignal
) => {
  const on = (
    target: EventTarget,
    type: string,
    listener: (event: Event) => void
  ) => target.addEventListener(type, listener, { signal })

  let pressedOutside = false
  // What happens inside stays inside: menus and shortcuts beneath ignore it.
  on(dialog, 'keydown', (event) => event.stopPropagation())
  on(dialog, 'pointerdown', (event) => {
    event.stopPropagation()
    pressedOutside = event.target === dialog
  })
  on(dialog, 'click', (event) => {
    event.stopPropagation()
    // The content fills the box, so the dialog itself is its backdrop.
    if (pressedOutside && event.target === dialog) finish(null)
  })
  on(confirmPart(dialog, 'cancel'), 'click', () => finish(null))
  on(confirmPart(dialog, 'accept'), 'click', () => finish('confirm'))
  for (const { id } of options.alternatives ?? []) {
    const button = dialog.querySelector(`[data-confirm-alternative="${id}"]`)
    if (button) on(button, 'click', () => finish(id))
  }
  on(dialog, 'cancel', (event) => {
    event.preventDefault()
    finish(null)
  })
  // Late `close` events of the question before find the dialog open.
  on(dialog, 'close', () => {
    if (!dialog.open) finish(null)
  })
  on(document, 'astro:before-swap', () => finish(null))
  on(window, 'resize', () => layoutConfirm(dialog, options.anchor))
}
