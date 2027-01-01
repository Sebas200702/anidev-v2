/**
 * Sends the answer of the phone.
 *
 * @module domains/auth/components/device-approval/script
 */
import { setFormAlert } from '@components/form-alert/script'
import { clientText } from '@shared/i18n/translate/client'

const send = async (
  userCode: string,
  isApproved: boolean
): Promise<boolean> => {
  const response = await fetch('/api/auth/device/decision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userCode, isApproved }),
  })
  if (!response.ok) throw new Error(`decision answered ${response.status}`)
  const body = (await response.json()) as { data: { isDone: boolean } }
  return body.data.isDone
}

const finish = (root: HTMLElement, text: string): void => {
  const message = document.createElement('p')
  message.role = 'status'
  message.className = 'text-18 font-bold'
  message.textContent = text
  root.replaceChildren(message)
}

/** Wires the two answers of the page shown, if it has them. */
export const initDeviceApproval = (): void => {
  const root = document.querySelector<HTMLElement>('[data-device-approval]')
  if (!root || root.dataset.bound) return
  root.dataset.bound = 'true'
  const buttons = root.querySelectorAll<HTMLButtonElement>(
    '[data-device-decision]'
  )
  const answer = async (isApproved: boolean) => {
    for (const button of buttons) button.disabled = true
    try {
      const isDone = await send(root.dataset.deviceApproval ?? '', isApproved)
      if (!isDone)
        return finish(
          root,
          clientText('That code expired. Use the new one on your TV.')
        )
      finish(
        root,
        isApproved
          ? clientText('Done. Your TV is signing in.')
          : clientText('The TV was not signed in.')
      )
    } catch {
      setFormAlert(root, clientText('That did not work. Try again.'))
      for (const button of buttons) button.disabled = false
    }
  }
  for (const button of buttons)
    button.addEventListener('click', () => {
      void answer(button.dataset.deviceDecision === 'approve')
    })
}
