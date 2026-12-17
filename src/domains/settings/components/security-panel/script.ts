/**
 * Client controller of `SecurityPanel`.
 *
 * @module domains/settings/components/security-panel/script
 */
import { announce } from '@settings/components/settings-page/script'
import { bindPasswordForm } from './password'

const FRESH_HINT = 'Sign in again to do this'

/** What went wrong, in a few words. */
const describeFailure = async (response: Response): Promise<string> => {
  const payload = await response.json().catch(() => undefined)
  return payload?.code === 'SESSION_NOT_FRESH'
    ? FRESH_HINT
    : 'It did not work. Try again'
}

/** Closes a session or unlinks an account, then shows the page as it is. */
const act = async (button: HTMLButtonElement) => {
  button.disabled = true
  try {
    const response = await fetch(button.dataset.securityAction ?? '', {
      method: 'DELETE',
    })
    if (response.ok) {
      window.location.reload()
      return
    }
    announce(await describeFailure(response))
  } catch {
    announce('You seem to be offline')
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
  bindPasswordForm(root, signal)
  return () => controller.abort()
}
