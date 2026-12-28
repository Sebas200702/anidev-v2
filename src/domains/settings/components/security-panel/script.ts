/**
 * Client controller of `SecurityPanel`.
 *
 * @module domains/settings/components/security-panel/script
 */
import { clientText } from '@shared/i18n/translate/client'
import { confirmAction } from '@components/confirm'
import { toastAfterReload } from '@components/toaster'
import { toastFailure } from '@settings/utils/change-toast'
import { describeAction } from './actions'
import { bindLinkResult } from './link-result'
import { bindPasswordForm } from './password'

const FRESH_HINT = 'Sign in again to do this'

/** What went wrong, in a few words. */
const describeFailure = async (response: Response): Promise<string> => {
  const payload = await response.json().catch(() => undefined)
  return payload?.code === 'SESSION_NOT_FRESH'
    ? clientText(FRESH_HINT)
    : clientText('It did not work. Try again')
}

/** Closes a session or unlinks an account, then shows the page as it is. */
const act = async (button: HTMLButtonElement) => {
  const { ask, done, failed } = describeAction(button)
  if (!(await confirmAction({ ...ask, anchor: button }))) return
  const url = button.dataset.securityAction ?? ''
  button.disabled = true
  try {
    const response = await fetch(url, { method: 'DELETE' })
    if (response.ok) {
      toastAfterReload({ kind: 'success', title: done })
      window.location.reload()
      return
    }
    toastFailure(url, failed, { detail: await describeFailure(response) })
  } catch {
    toastFailure(url, failed, { detail: clientText('You seem to be offline') })
  }
  button.disabled = false
}

/**
 * Wires the panel.
 *
 * @returns A disposer, or `undefined` on any other page
 */
export const initSecurityPanel = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-security-panel]')
  if (!root) return
  const controller = new AbortController()
  const { signal } = controller
  root.addEventListener(
    'click',
    (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>(
        '[data-security-action]'
      )
      if (button) void act(button)
    },
    { signal }
  )
  bindLinkResult(root, signal)
  bindPasswordForm(root, signal)
  return () => controller.abort()
}
