/**
 * Writes a question into the dialog, as text.
 *
 * @module shared/components/confirm/fill
 */
import { readMessages } from '@shared/i18n/client'
import { confirmEnglish } from './messages.en'
import { ACCEPT, ALTERNATIVE } from './styles'
import type { ConfirmOptions } from './types'

export const confirmPart = <T extends HTMLElement = HTMLButtonElement>(
  dialog: HTMLElement,
  name: string
) => dialog.querySelector<T>(`[data-confirm-${name}]`) as T

export const fillConfirm = (
  dialog: HTMLDialogElement,
  options: ConfirmOptions
) => {
  const { title, body, confirmLabel, alternatives = [] } = options
  confirmPart(dialog, 'title').textContent = title
  const text = confirmPart(dialog, 'body')
  text.textContent = body ?? ''
  text.hidden = !body
  if (body) dialog.setAttribute('aria-describedby', 'confirm-body')
  else dialog.removeAttribute('aria-describedby')
  dialog.setAttribute('aria-labelledby', 'confirm-title')
  confirmPart(dialog, 'cancel').textContent =
    options.cancelLabel ?? readMessages('confirm', confirmEnglish).cancel
  const accept = confirmPart(dialog, 'accept')
  accept.textContent = confirmLabel
  accept.className = ACCEPT[options.tone ?? 'danger']
  confirmPart<HTMLElement>(dialog, 'alternatives').replaceChildren(
    ...alternatives.map(({ id, label }) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.confirmAlternative = id
      button.className = ALTERNATIVE
      button.textContent = label
      return button
    })
  )
  dialog.toggleAttribute('data-alternative', alternatives.length === 1)
  dialog.toggleAttribute('data-many', alternatives.length > 1)
}
