/**
 * The ticket: says what was printed and opens the create dialog for it.
 *
 * @module domains/party/components/party-ticket/script
 * @remarks Picking is plain radios and CSS. The create link leads to sign-in
 * without scripts; here it opens the lobby's dialog, which has its own.
 */
import { asButton } from '@components/closing-cta/as-button'
import { openModal } from '@components/modal'
import { clientText } from '@shared/i18n/translate/client'

export const initPartyTicket = (root: HTMLElement): void => {
  const create = root.querySelector<HTMLElement>('[data-ticket-create]')
  const status = root.querySelector('[data-ticket-status]')
  if (!create) return
  const picked = () => root.querySelector<HTMLInputElement>('input:checked')
  const sync = () => {
    const input = picked()
    create.setAttribute('aria-disabled', String(!input))
    if (status)
      status.textContent = input
        ? clientText('Ticket printed: {title}, {detail}.', {
            title: input.dataset.title ?? '',
            detail: input.dataset.detail ?? '',
          })
        : ''
  }

  const open = (event: Event) => {
    event.preventDefault()
    const input = picked()
    const dialog = document.getElementById(root.dataset.modal ?? '')
    if (!input || !(dialog instanceof HTMLDialogElement)) return
    // A guest's form ships hidden: the dialog shows them the sign-in message.
    const form = dialog.querySelector<HTMLFormElement>('[data-create-room]')
    if (form) {
      form.dataset.startPath = input.dataset.path
      const name = form.querySelector<HTMLInputElement>('[name="name"]')
      if (name && !name.value) name.value = input.dataset.title ?? ''
      dialog.addEventListener('close', () => delete form.dataset.startPath, {
        once: true,
      })
    }
    openModal(dialog)
  }

  asButton(create)
  root.addEventListener('change', sync)
  // The reset button unchecks after this event.
  root.addEventListener('reset', () => setTimeout(sync))
  create.addEventListener('click', open)
  sync()
}
