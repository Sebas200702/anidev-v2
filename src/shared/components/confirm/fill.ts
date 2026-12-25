/**
 * Writes a question into the dialog, as text.
 *
 * @module shared/components/confirm/fill
 */
import { ACCEPT } from './styles'
import type { ConfirmOptions } from './types'

export const confirmPart = <T extends HTMLElement = HTMLButtonElement>(
  dialog: HTMLElement,
  name: string
) => dialog.querySelector<T>(`[data-confirm-${name}]`) as T

export const fillConfirm = (
  dialog: HTMLDialogElement,
  options: ConfirmOptions
) => {
  const { title, body, confirmLabel, alternative } = options
  confirmPart(dialog, 'title').textContent = title
  const text = confirmPart(dialog, 'body')
  text.textContent = body ?? ''
  text.hidden = !body
  if (body) dialog.setAttribute('aria-describedby', 'confirm-body')
  else dialog.removeAttribute('aria-describedby')
  dialog.setAttribute('aria-labelledby', 'confirm-title')
  confirmPart(dialog, 'cancel').textContent = options.cancelLabel ?? 'Cancel'
  const accept = confirmPart(dialog, 'accept')
  accept.textContent = confirmLabel
  accept.className = ACCEPT[options.tone ?? 'danger']
  const middle = confirmPart(dialog, 'alternative')
  middle.textContent = alternative?.label ?? ''
  middle.hidden = !alternative
  dialog.toggleAttribute('data-alternative', Boolean(alternative))
}
